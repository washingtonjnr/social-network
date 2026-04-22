// src/lib/domain/user/contracts/i-refresh-token.repository.ts

export class RefreshToken {
  constructor(
    readonly id: string,
    readonly userId: string,
    readonly tokenHash: string,
    readonly expiresAt: Date,
    readonly revoked: boolean,
    readonly createdAt: Date,
  ) {}
}

export interface IRefreshTokenRepository {
  findByTokenHash(hash: string): Promise<RefreshToken | null>;
  create(token: RefreshToken): Promise<RefreshToken>;
  revoke(id: string): Promise<void>;
  deleteExpiredByUserId(userId: string): Promise<void>;
}
