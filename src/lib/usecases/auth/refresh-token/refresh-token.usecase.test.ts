// src/lib/usecases/auth/refresh-token.usecase.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { RefreshTokenUseCase } from "./refresh-token.usecase";
import {
  type IRefreshTokenRepository,
  RefreshToken,
} from "@/src/lib/domain/user/contracts/i-refresh-token.repository";
import { type JwtService } from "@/src/lib/infra/services/jwt/jwt.service";
import { type PasswordService } from "@/src/lib/infra/services/password/password.service";

const makeRefreshTokenRepo = (): IRefreshTokenRepository => ({
  findByTokenHash: vi.fn(),
  create: vi
    .fn()
    .mockResolvedValue(
      new RefreshToken(
        "new-rt-id",
        "user-id",
        "new-hash",
        new Date(),
        false,
        new Date(),
      ),
    ),
  revoke: vi.fn().mockResolvedValue(undefined),
  deleteExpiredByUserId: vi.fn(),
});

const makePasswordService = (): PasswordService =>
  ({
    hash: vi.fn().mockResolvedValue("hashed-token"),
    compare: vi.fn(),
  }) as unknown as PasswordService;

const makeJwtService = (): JwtService =>
  ({
    sign: vi.fn().mockResolvedValue("new-access-token"),
    verify: vi.fn(),
  }) as unknown as JwtService;

const makeValidRecord = (
  overrides?: Partial<{ revoked: boolean; expiresAt: Date }>,
) =>
  new RefreshToken(
    "rt-id",
    "user-id",
    "hashed-token",
    overrides?.expiresAt ?? new Date(Date.now() + 86400000),
    overrides?.revoked ?? false,
    new Date(),
  );

describe("RefreshTokenUseCase", () => {
  let refreshTokenRepo: IRefreshTokenRepository;
  let passwordService: PasswordService;
  let jwtService: JwtService;
  let useCase: RefreshTokenUseCase;

  beforeEach(() => {
    refreshTokenRepo = makeRefreshTokenRepo();
    passwordService = makePasswordService();
    jwtService = makeJwtService();
    useCase = new RefreshTokenUseCase(
      refreshTokenRepo,
      passwordService,
      jwtService,
    );
  });

  it("returns UnauthorizedError when input is invalid (missing refreshToken)", async () => {
    const result = await useCase.execute({});
    expect(result.isLeft()).toBe(true);
    expect(result.value).toMatchObject({ name: "UnauthorizedError" });
  });

  it("returns UnauthorizedError when input is not an object", async () => {
    const result = await useCase.execute(null);
    expect(result.isLeft()).toBe(true);
    expect(result.value).toMatchObject({ name: "UnauthorizedError" });
  });

  it("returns UnauthorizedError when token record is not found", async () => {
    vi.mocked(refreshTokenRepo.findByTokenHash).mockResolvedValue(null);
    const result = await useCase.execute({ refreshToken: "raw-token" });
    expect(result.isLeft()).toBe(true);
    expect(result.value).toMatchObject({ name: "UnauthorizedError" });
  });

  it("returns UnauthorizedError when token is revoked", async () => {
    vi.mocked(refreshTokenRepo.findByTokenHash).mockResolvedValue(
      makeValidRecord({ revoked: true }),
    );
    const result = await useCase.execute({ refreshToken: "raw-token" });
    expect(result.isLeft()).toBe(true);
    expect(result.value).toMatchObject({ name: "UnauthorizedError" });
  });

  it("returns UnauthorizedError when token is expired", async () => {
    vi.mocked(refreshTokenRepo.findByTokenHash).mockResolvedValue(
      makeValidRecord({ expiresAt: new Date(Date.now() - 1000) }),
    );
    const result = await useCase.execute({ refreshToken: "raw-token" });
    expect(result.isLeft()).toBe(true);
    expect(result.value).toMatchObject({ name: "UnauthorizedError" });
  });

  it("revokes old token and creates new one on success", async () => {
    vi.mocked(refreshTokenRepo.findByTokenHash).mockResolvedValue(
      makeValidRecord(),
    );

    await useCase.execute({ refreshToken: "raw-token" });

    expect(refreshTokenRepo.revoke).toHaveBeenCalledWith("rt-id");
    expect(refreshTokenRepo.create).toHaveBeenCalledTimes(1);
  });

  it("returns right with new access and refresh tokens on success", async () => {
    vi.mocked(refreshTokenRepo.findByTokenHash).mockResolvedValue(
      makeValidRecord(),
    );

    const result = await useCase.execute({ refreshToken: "raw-token" });

    expect(result.isRight()).toBe(true);
    if (result.isRight()) {
      expect(result.value.accessToken).toBe("new-access-token");
      expect(typeof result.value.refreshToken).toBe("string");
      expect(result.value.refreshToken).toBeTruthy();
    }
  });

  it("signs a new JWT with sub equal to userId from old token", async () => {
    vi.mocked(refreshTokenRepo.findByTokenHash).mockResolvedValue(
      makeValidRecord(),
    );

    await useCase.execute({ refreshToken: "raw-token" });

    expect(jwtService.sign).toHaveBeenCalledWith({ sub: "user-id" }, "15m");
  });

  it("hashes the raw token before querying the repository", async () => {
    vi.mocked(refreshTokenRepo.findByTokenHash).mockResolvedValue(
      makeValidRecord(),
    );

    await useCase.execute({ refreshToken: "raw-token" });

    expect(passwordService.hash).toHaveBeenCalledWith("raw-token");
    expect(refreshTokenRepo.findByTokenHash).toHaveBeenCalledWith(
      "hashed-token",
    );
  });
});
