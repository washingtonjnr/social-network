// src/lib/usecases/auth/me.usecase.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { MeUseCase } from "./me.usecase";
import { type IUserRepository } from "@/src/lib/domain/user/contracts/i-user.repository";
import { User } from "@/src/lib/domain/user/user.entity";
import { type JwtService } from "@/src/lib/infra/services/jwt/jwt.service";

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

const makeJwtService = (): JwtService =>
  ({
    sign: vi.fn(),
    verify: vi.fn(),
  }) as unknown as JwtService;

describe("MeUseCase", () => {
  let userRepo: IUserRepository;
  let jwtService: JwtService;
  let useCase: MeUseCase;

  beforeEach(() => {
    userRepo = makeUserRepo();
    jwtService = makeJwtService();
    useCase = new MeUseCase(userRepo, jwtService);
  });

  it("returns UnauthorizedError when input is null", async () => {
    const result = await useCase.execute(null);
    expect(result.isLeft()).toBe(true);
    expect(result.value).toMatchObject({ name: "UnauthorizedError" });
  });

  it("returns UnauthorizedError when input is not an object", async () => {
    const result = await useCase.execute("not-an-object");
    expect(result.isLeft()).toBe(true);
    expect(result.value).toMatchObject({ name: "UnauthorizedError" });
  });

  it("returns UnauthorizedError when accessToken field is missing", async () => {
    const result = await useCase.execute({});
    expect(result.isLeft()).toBe(true);
    expect(result.value).toMatchObject({ name: "UnauthorizedError" });
  });

  it("returns UnauthorizedError when accessToken is not a string", async () => {
    const result = await useCase.execute({ accessToken: 12345 });
    expect(result.isLeft()).toBe(true);
    expect(result.value).toMatchObject({ name: "UnauthorizedError" });
  });

  it("returns UnauthorizedError when JWT verification returns null", async () => {
    vi.mocked(jwtService.verify).mockResolvedValue(null);
    const result = await useCase.execute({ accessToken: "invalid-token" });
    expect(result.isLeft()).toBe(true);
    expect(result.value).toMatchObject({ name: "UnauthorizedError" });
  });

  it("returns UnauthorizedError when JWT payload has no sub", async () => {
    vi.mocked(jwtService.verify).mockResolvedValue({ iat: 1234567890 });
    const result = await useCase.execute({ accessToken: "token-without-sub" });
    expect(result.isLeft()).toBe(true);
    expect(result.value).toMatchObject({ name: "UnauthorizedError" });
  });

  it("returns UnauthorizedError when JWT payload sub is not a string", async () => {
    vi.mocked(jwtService.verify).mockResolvedValue({ sub: 12345 });
    const result = await useCase.execute({
      accessToken: "token-with-numeric-sub",
    });
    expect(result.isLeft()).toBe(true);
    expect(result.value).toMatchObject({ name: "UnauthorizedError" });
  });

  it("returns NotFoundError when user is not found in repository", async () => {
    vi.mocked(jwtService.verify).mockResolvedValue({ sub: "nonexistent-id" });
    vi.mocked(userRepo.findById).mockResolvedValue(null);

    const result = await useCase.execute({ accessToken: "valid-token" });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toMatchObject({ name: "NotFoundError" });
  });

  it("returns right with user public dto on success", async () => {
    vi.mocked(jwtService.verify).mockResolvedValue({ sub: "user-id-1" });
    vi.mocked(userRepo.findById).mockResolvedValue(mockUser);

    const result = await useCase.execute({ accessToken: "valid-token" });

    expect(result.isRight()).toBe(true);
    if (result.isRight()) {
      expect(result.value).toEqual(mockUser.toPublic());
    }
  });

  it("calls findById with the sub extracted from JWT payload", async () => {
    vi.mocked(jwtService.verify).mockResolvedValue({ sub: "user-id-1" });
    vi.mocked(userRepo.findById).mockResolvedValue(mockUser);

    await useCase.execute({ accessToken: "valid-token" });

    expect(userRepo.findById).toHaveBeenCalledWith("user-id-1");
  });
});
