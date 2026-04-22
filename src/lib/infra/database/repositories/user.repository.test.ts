// src/lib/infra/database/repositories/user.repository.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { UserRepository } from "./user.repository";
import { type IDatabase } from "@/src/lib/infra/database/contracts/i-database";
import { User } from "@/src/lib/domain/user/user.entity";

vi.mock("@/src/lib/infra/database/prisma/client", () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
    },
  },
}));

import { prisma } from "@/src/lib/infra/database/prisma/client";

const mockUser = new User(
  "user-id-1",
  "Alice",
  "alice",
  "alice@example.com",
  "hashed-password",
  null,
  false,
);

const makePrismaRow = () => ({
  id: "user-id-1",
  name: "Alice",
  username: "alice",
  email: "alice@example.com",
  passwordHash: "hashed-password",
  avatarUrl: null,
  isPrivate: false,
});

const makeDb = (): IDatabase<User> => ({
  find: vi.fn(),
  findAll: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  softDelete: vi.fn(),
});

describe("UserRepository", () => {
  let db: IDatabase<User>;
  let repo: UserRepository;

  beforeEach(() => {
    db = makeDb();
    repo = new UserRepository(db);
    vi.clearAllMocks();
  });

  it("delegates findById to db.find", async () => {
    vi.mocked(db.find).mockResolvedValue(mockUser);
    const result = await repo.findById("user-id-1");
    expect(db.find).toHaveBeenCalledWith("user-id-1");
    expect(result).toEqual(mockUser);
  });

  it("delegates findAll to db.findAll", async () => {
    vi.mocked(db.findAll).mockResolvedValue([mockUser]);
    const result = await repo.findAll();
    expect(db.findAll).toHaveBeenCalled();
    expect(result).toEqual([mockUser]);
  });

  it("delegates create to db.create", async () => {
    vi.mocked(db.create).mockResolvedValue(mockUser);
    const result = await repo.create(mockUser);
    expect(db.create).toHaveBeenCalledWith(mockUser);
    expect(result).toEqual(mockUser);
  });

  it("delegates update to db.update", async () => {
    vi.mocked(db.update).mockResolvedValue(mockUser);
    const result = await repo.update(mockUser);
    expect(db.update).toHaveBeenCalledWith(mockUser);
    expect(result).toEqual(mockUser);
  });

  it("delegates delete to db.delete", async () => {
    vi.mocked(db.delete).mockResolvedValue(undefined);
    await repo.delete("user-id-1");
    expect(db.delete).toHaveBeenCalledWith("user-id-1");
  });

  it("findByEmail queries prisma directly and maps to User", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(makePrismaRow() as never);
    const result = await repo.findByEmail("alice@example.com");
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: "alice@example.com" },
    });
    expect(result).toBeInstanceOf(User);
    expect(result?.email).toBe("alice@example.com");
  });

  it("findByEmail returns null when user not found", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null);
    const result = await repo.findByEmail("nobody@example.com");
    expect(result).toBeNull();
  });

  it("findByUsername queries prisma directly and maps to User", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(makePrismaRow() as never);
    const result = await repo.findByUsername("alice");
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { username: "alice" },
    });
    expect(result).toBeInstanceOf(User);
    expect(result?.username).toBe("alice");
  });

  it("findByUsername returns null when user not found", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null);
    const result = await repo.findByUsername("nobody");
    expect(result).toBeNull();
  });

  it("toDomain correctly maps all fields", () => {
    const row = makePrismaRow();
    const user = repo.toDomain(row);
    expect(user.id).toBe(row.id);
    expect(user.name).toBe(row.name);
    expect(user.username).toBe(row.username);
    expect(user.email).toBe(row.email);
    expect(user.passwordHash).toBe(row.passwordHash);
    expect(user.avatarUrl).toBeNull();
    expect(user.isPrivate).toBe(false);
  });
});
