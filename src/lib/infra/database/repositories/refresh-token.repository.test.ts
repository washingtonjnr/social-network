// src/lib/infra/database/repositories/refresh-token.repository.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { RefreshTokenRepository } from "./refresh-token.repository";
import { type IDatabase } from "@/src/lib/infra/database/contracts/i-database";
import { RefreshToken } from "@/src/lib/domain/user/contracts/i-refresh-token.repository";

vi.mock("@/src/lib/infra/database/prisma/client", () => ({
  prisma: {
    refreshToken: {
      findUnique: vi.fn(),
      update: vi.fn(),
      deleteMany: vi.fn(),
    },
  },
}));

import { prisma } from "@/src/lib/infra/database/prisma/client";

const now = new Date();
const future = new Date(Date.now() + 86400000);

const mockRecord = new RefreshToken("rt-id", "user-id", "token-hash", future, false, now);

const makePrismaRow = () => ({
  id: "rt-id",
  userId: "user-id",
  tokenHash: "token-hash",
  expiresAt: future,
  revoked: false,
  createdAt: now,
});

const makeDb = (): IDatabase<RefreshToken> => ({
  find: vi.fn(),
  findAll: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  softDelete: vi.fn(),
});

describe("RefreshTokenRepository", () => {
  let db: IDatabase<RefreshToken>;
  let repo: RefreshTokenRepository;

  beforeEach(() => {
    db = makeDb();
    repo = new RefreshTokenRepository(db);
    vi.clearAllMocks();
  });

  it("delegates create to db.create", async () => {
    vi.mocked(db.create).mockResolvedValue(mockRecord);
    const result = await repo.create(mockRecord);
    expect(db.create).toHaveBeenCalledWith(mockRecord);
    expect(result).toEqual(mockRecord);
  });

  it("findByTokenHash queries prisma directly and maps to RefreshToken", async () => {
    vi.mocked(prisma.refreshToken.findUnique).mockResolvedValue(makePrismaRow() as never);
    const result = await repo.findByTokenHash("token-hash");
    expect(prisma.refreshToken.findUnique).toHaveBeenCalledWith({
      where: { tokenHash: "token-hash" },
    });
    expect(result).toBeInstanceOf(RefreshToken);
    expect(result?.id).toBe("rt-id");
  });

  it("findByTokenHash returns null when not found", async () => {
    vi.mocked(prisma.refreshToken.findUnique).mockResolvedValue(null);
    const result = await repo.findByTokenHash("nonexistent-hash");
    expect(result).toBeNull();
  });

  it("revoke calls prisma.refreshToken.update with revoked: true", async () => {
    vi.mocked(prisma.refreshToken.update).mockResolvedValue(makePrismaRow() as never);
    await repo.revoke("rt-id");
    expect(prisma.refreshToken.update).toHaveBeenCalledWith({
      where: { id: "rt-id" },
      data: { revoked: true },
    });
  });

  it("deleteExpiredByUserId calls prisma.refreshToken.deleteMany with correct args", async () => {
    vi.mocked(prisma.refreshToken.deleteMany).mockResolvedValue({ count: 2 } as never);
    await repo.deleteExpiredByUserId("user-id");
    expect(prisma.refreshToken.deleteMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId: "user-id",
          expiresAt: expect.objectContaining({ lt: expect.any(Date) }),
        }),
      }),
    );
  });

  it("toDomain correctly maps all fields", () => {
    const row = makePrismaRow();
    const token = repo.toDomain(row);
    expect(token.id).toBe(row.id);
    expect(token.userId).toBe(row.userId);
    expect(token.tokenHash).toBe(row.tokenHash);
    expect(token.expiresAt).toEqual(row.expiresAt);
    expect(token.revoked).toBe(false);
    expect(token.createdAt).toEqual(row.createdAt);
  });
});
