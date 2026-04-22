// src/lib/usecases/auth/logout.usecase.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { LogoutUseCase } from "./logout.usecase";
import {
  type IRefreshTokenRepository,
  RefreshToken,
} from "@/src/lib/domain/user/contracts/i-refresh-token.repository";
import { type PasswordService } from "@/src/lib/infra/services/password/password.service";

const makeRefreshTokenRepo = (): IRefreshTokenRepository => ({
  findByTokenHash: vi.fn(),
  create: vi.fn(),
  revoke: vi.fn(),
  deleteExpiredByUserId: vi.fn(),
});

const makePasswordService = (): PasswordService =>
  ({
    hash: vi.fn().mockResolvedValue("hashed-token"),
    compare: vi.fn(),
  }) as unknown as PasswordService;

const makeValidRecord = () =>
  new RefreshToken(
    "rt-id",
    "user-id",
    "hashed-token",
    new Date(Date.now() + 86400000),
    false,
    new Date(),
  );

describe("LogoutUseCase", () => {
  let refreshTokenRepo: IRefreshTokenRepository;
  let passwordService: PasswordService;
  let useCase: LogoutUseCase;

  beforeEach(() => {
    refreshTokenRepo = makeRefreshTokenRepo();
    passwordService = makePasswordService();
    useCase = new LogoutUseCase(refreshTokenRepo, passwordService);
  });

  it("returns right(undefined) when input has no refreshToken field", async () => {
    const result = await useCase.execute({});
    expect(result.isRight()).toBe(true);
    expect(result.value).toBeUndefined();
  });

  it("returns right(undefined) when input is null", async () => {
    const result = await useCase.execute(null);
    expect(result.isRight()).toBe(true);
  });

  it("returns right(undefined) when input is not an object", async () => {
    const result = await useCase.execute("bad-input");
    expect(result.isRight()).toBe(true);
  });

  it("returns right(undefined) when refreshToken is not a string", async () => {
    const result = await useCase.execute({ refreshToken: 42 });
    expect(result.isRight()).toBe(true);
  });

  it("returns right(undefined) when token record is not found", async () => {
    vi.mocked(refreshTokenRepo.findByTokenHash).mockResolvedValue(null);
    const result = await useCase.execute({ refreshToken: "some-token" });
    expect(result.isRight()).toBe(true);
    expect(refreshTokenRepo.revoke).not.toHaveBeenCalled();
  });

  it("returns right(undefined) when token is already revoked", async () => {
    const revokedRecord = new RefreshToken(
      "rt-id",
      "user-id",
      "hashed-token",
      new Date(Date.now() + 86400000),
      true,
      new Date(),
    );
    vi.mocked(refreshTokenRepo.findByTokenHash).mockResolvedValue(
      revokedRecord,
    );

    const result = await useCase.execute({ refreshToken: "some-token" });
    expect(result.isRight()).toBe(true);
    expect(refreshTokenRepo.revoke).not.toHaveBeenCalled();
  });

  it("revokes token and returns right(undefined) on success", async () => {
    vi.mocked(refreshTokenRepo.findByTokenHash).mockResolvedValue(
      makeValidRecord(),
    );
    vi.mocked(refreshTokenRepo.revoke).mockResolvedValue(undefined);

    const result = await useCase.execute({ refreshToken: "valid-raw-token" });

    expect(result.isRight()).toBe(true);
    expect(refreshTokenRepo.revoke).toHaveBeenCalledWith("rt-id");
  });

  it("hashes the raw refresh token before looking it up", async () => {
    vi.mocked(refreshTokenRepo.findByTokenHash).mockResolvedValue(
      makeValidRecord(),
    );
    vi.mocked(refreshTokenRepo.revoke).mockResolvedValue(undefined);

    await useCase.execute({ refreshToken: "raw-token" });

    expect(passwordService.hash).toHaveBeenCalledWith("raw-token");
    expect(refreshTokenRepo.findByTokenHash).toHaveBeenCalledWith(
      "hashed-token",
    );
  });
});
