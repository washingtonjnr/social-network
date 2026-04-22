// src/lib/usecases/auth/login.usecase.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { LoginUseCase } from "./login.usecase";
import { type IUserRepository } from "@/src/lib/domain/user/contracts/i-user.repository";
import { type IRefreshTokenRepository } from "@/src/lib/domain/user/contracts/i-refresh-token.repository";
import { User } from "@/src/lib/domain/user/user.entity";
import { type JwtService } from "@/src/lib/infra/services/jwt/jwt.service";
import { type PasswordService } from "@/src/lib/infra/services/password/password.service";
import { RefreshToken } from "@/src/lib/domain/user/contracts/i-refresh-token.repository";

const mockUser = new User(
  "user-id-1",
  "Alice",
  "alice",
  "alice@example.com",
  "hashed-password",
  null,
  false,
);

const makeUserRepo = (): IUserRepository => ({
  findById: vi.fn(),
  findByEmail: vi.fn(),
  findByUsername: vi.fn(),
  findAll: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
});

const makeRefreshTokenRepo = (): IRefreshTokenRepository => ({
  findByTokenHash: vi.fn(),
  create: vi
    .fn()
    .mockResolvedValue(
      new RefreshToken(
        "rt-id",
        "user-id-1",
        "hash",
        new Date(),
        false,
        new Date(),
      ),
    ),
  revoke: vi.fn(),
  deleteExpiredByUserId: vi.fn(),
});

const makePasswordService = (): PasswordService =>
  ({
    hash: vi.fn().mockResolvedValue("hashed-token"),
    compare: vi.fn(),
  }) as unknown as PasswordService;

const makeJwtService = (): JwtService =>
  ({
    sign: vi.fn().mockResolvedValue("access-token-jwt"),
    verify: vi.fn(),
  }) as unknown as JwtService;

describe("LoginUseCase", () => {
  let userRepo: IUserRepository;
  let refreshTokenRepo: IRefreshTokenRepository;
  let passwordService: PasswordService;
  let jwtService: JwtService;
  let useCase: LoginUseCase;

  beforeEach(() => {
    userRepo = makeUserRepo();
    refreshTokenRepo = makeRefreshTokenRepo();
    passwordService = makePasswordService();
    jwtService = makeJwtService();
    useCase = new LoginUseCase(
      userRepo,
      refreshTokenRepo,
      passwordService,
      jwtService,
    );
  });

  it("returns ValidationError when input is invalid", async () => {
    const result = await useCase.execute({ identifier: "", password: "" });
    expect(result.isLeft()).toBe(true);
    expect(result.value).toMatchObject({ name: "ValidationError" });
  });

  it("returns ValidationError when password is too short", async () => {
    const result = await useCase.execute({
      identifier: "alice",
      password: "123",
    });
    expect(result.isLeft()).toBe(true);
    expect(result.value).toMatchObject({ name: "ValidationError" });
  });

  it("returns generic error when user not found by email", async () => {
    vi.mocked(userRepo.findByEmail).mockResolvedValue(null);
    const result = await useCase.execute({
      identifier: "noone@example.com",
      password: "password123",
    });
    expect(result.isLeft()).toBe(true);
    expect((result.value as Error).message).toBe("Credenciais inválidas.");
  });

  it("returns generic error when user not found by username", async () => {
    vi.mocked(userRepo.findByUsername).mockResolvedValue(null);
    const result = await useCase.execute({
      identifier: "noone",
      password: "password123",
    });
    expect(result.isLeft()).toBe(true);
    expect((result.value as Error).message).toBe("Credenciais inválidas.");
  });

  it("routes to findByEmail when identifier contains @", async () => {
    vi.mocked(userRepo.findByEmail).mockResolvedValue(null);
    await useCase.execute({
      identifier: "alice@example.com",
      password: "password123",
    });
    expect(userRepo.findByEmail).toHaveBeenCalledWith("alice@example.com");
    expect(userRepo.findByUsername).not.toHaveBeenCalled();
  });

  it("routes to findByUsername when identifier has no @", async () => {
    vi.mocked(userRepo.findByUsername).mockResolvedValue(null);
    await useCase.execute({ identifier: "alice", password: "password123" });
    expect(userRepo.findByUsername).toHaveBeenCalledWith("alice");
    expect(userRepo.findByEmail).not.toHaveBeenCalled();
  });

  it("returns generic error when password does not match", async () => {
    vi.mocked(userRepo.findByEmail).mockResolvedValue(mockUser);
    vi.mocked(passwordService.compare).mockResolvedValue(false);
    const result = await useCase.execute({
      identifier: "alice@example.com",
      password: "wrongpassword",
    });
    expect(result.isLeft()).toBe(true);
    expect((result.value as Error).message).toBe("Credenciais inválidas.");
  });

  it("returns right with tokens and user on success (email)", async () => {
    vi.mocked(userRepo.findByEmail).mockResolvedValue(mockUser);
    vi.mocked(passwordService.compare).mockResolvedValue(true);

    const result = await useCase.execute({
      identifier: "alice@example.com",
      password: "password123",
    });

    expect(result.isRight()).toBe(true);
    if (result.isRight()) {
      expect(result.value.user).toEqual(mockUser.toPublic());
      expect(result.value.accessToken).toBe("access-token-jwt");
      expect(typeof result.value.refreshToken).toBe("string");
      expect(result.value.refreshToken).toBeTruthy();
    }
  });

  it("returns right with tokens and user on success (username)", async () => {
    vi.mocked(userRepo.findByUsername).mockResolvedValue(mockUser);
    vi.mocked(passwordService.compare).mockResolvedValue(true);

    const result = await useCase.execute({
      identifier: "alice",
      password: "password123",
    });

    expect(result.isRight()).toBe(true);
    if (result.isRight()) {
      expect(result.value.user.username).toBe("alice");
      expect(result.value.accessToken).toBe("access-token-jwt");
    }
  });

  it("returns ValidationError when refresh token store fails", async () => {
    vi.mocked(userRepo.findByEmail).mockResolvedValue(mockUser);
    vi.mocked(passwordService.compare).mockResolvedValue(true);
    vi.mocked(refreshTokenRepo.create).mockRejectedValue(new Error("DB error"));

    const result = await useCase.execute({
      identifier: "alice@example.com",
      password: "password123",
    });

    expect(result.isLeft()).toBe(true);
    expect((result.value as Error).message).toBe(
      "Não foi possível criar sessão.",
    );
  });

  it("signs JWT with sub equal to user id", async () => {
    vi.mocked(userRepo.findByEmail).mockResolvedValue(mockUser);
    vi.mocked(passwordService.compare).mockResolvedValue(true);

    await useCase.execute({
      identifier: "alice@example.com",
      password: "password123",
    });

    expect(jwtService.sign).toHaveBeenCalledWith({ sub: "user-id-1" }, "15m");
  });

  it("hashes the raw refresh token before storing", async () => {
    vi.mocked(userRepo.findByEmail).mockResolvedValue(mockUser);
    vi.mocked(passwordService.compare).mockResolvedValue(true);

    await useCase.execute({
      identifier: "alice@example.com",
      password: "password123",
    });

    expect(passwordService.hash).toHaveBeenCalledTimes(1);
  });
});
