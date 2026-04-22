// src/lib/infra/database/repositories/refresh-token.repository.ts
import { type IDatabase } from "@/src/lib/infra/database/contracts/i-database";
import {
  type IRefreshTokenRepository,
  RefreshToken,
} from "@/src/lib/domain/user/contracts/i-refresh-token.repository";
import { prisma } from "@/src/lib/infra/database/prisma/client";

export class RefreshTokenRepository implements IRefreshTokenRepository {
  constructor(private readonly db: IDatabase<RefreshToken>) {}

  create(token: RefreshToken): Promise<RefreshToken> {
    return this.db.create(token);
  }

  async findByTokenHash(hash: string): Promise<RefreshToken | null> {
    const row = await prisma.refreshToken.findUnique({
      where: { tokenHash: hash },
    });
    return row ? this.toDomain(row) : null;
  }

  async revoke(id: string): Promise<void> {
    await prisma.refreshToken.update({
      where: { id },
      data: { revoked: true },
    });
  }

  async deleteExpiredByUserId(userId: string): Promise<void> {
    await prisma.refreshToken.deleteMany({
      where: { userId, expiresAt: { lt: new Date() } },
    });
  }

  toDomain(row: {
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    revoked: boolean;
    createdAt: Date;
  }): RefreshToken {
    return new RefreshToken(
      row.id,
      row.userId,
      row.tokenHash,
      row.expiresAt,
      row.revoked,
      row.createdAt,
    );
  }
}
