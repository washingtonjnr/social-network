// src/lib/infra/factories/user.factory.ts
import { PrismaDatabase } from "@/src/lib/infra/database/prisma/prisma-database";
import { UserRepository } from "@/src/lib/infra/database/repositories/user.repository";
import { RefreshTokenRepository } from "@/src/lib/infra/database/repositories/refresh-token.repository";
import { JwtService } from "@/src/lib/infra/services/jwt/jwt.service";
import { PasswordService } from "@/src/lib/infra/services/password/password.service";
import { User } from "@/src/lib/domain/user/user.entity";
import { RefreshToken } from "@/src/lib/domain/user/contracts/i-refresh-token.repository";
import { LoginUseCase } from "@/src/lib/usecases/auth/login/login.usecase";
import { LogoutUseCase } from "@/src/lib/usecases/auth/logout/logout.usecase";
import { RefreshTokenUseCase } from "@/src/lib/usecases/auth/refresh-token/refresh-token.usecase";
import { MeUseCase } from "@/src/lib/usecases/user/me/me.usecase";
import { prisma } from "@/src/lib/infra/database/prisma/client";

const toDomainUser = (row: unknown): User => {
  const r = row as {
    id: string;
    name: string;
    username: string;
    email: string;
    passwordHash: string;
    avatarUrl: string | null;
    isPrivate: boolean;
  };
  return new User(
    r.id,
    r.name,
    r.username,
    r.email,
    r.passwordHash,
    r.avatarUrl,
    r.isPrivate,
  );
};

const toPersistenceUser = (user: User): Record<string, unknown> => ({
  id: user.id,
  name: user.name,
  username: user.username,
  email: user.email,
  passwordHash: user.passwordHash,
  avatarUrl: user.avatarUrl,
  isPrivate: user.isPrivate,
});

const toDomainRefreshToken = (row: unknown): RefreshToken => {
  const r = row as {
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    revoked: boolean;
    createdAt: Date;
  };
  return new RefreshToken(
    r.id,
    r.userId,
    r.tokenHash,
    r.expiresAt,
    r.revoked,
    r.createdAt,
  );
};

const toPersistenceRefreshToken = (
  token: RefreshToken,
): Record<string, unknown> => ({
  id: token.id,
  userId: token.userId,
  tokenHash: token.tokenHash,
  expiresAt: token.expiresAt,
  revoked: token.revoked,
  createdAt: token.createdAt,
});

export const makeUserRepository = () =>
  new UserRepository(
    new PrismaDatabase(prisma.user, toDomainUser, toPersistenceUser),
  );

export const makeRefreshTokenRepository = () =>
  new RefreshTokenRepository(
    new PrismaDatabase(
      prisma.refreshToken,
      toDomainRefreshToken,
      toPersistenceRefreshToken,
    ),
  );

export const makeLoginUseCase = () =>
  new LoginUseCase(
    makeUserRepository(),
    makeRefreshTokenRepository(),
    new PasswordService(),
    new JwtService(),
  );

export const makeLogoutUseCase = () =>
  new LogoutUseCase(makeRefreshTokenRepository(), new PasswordService());

export const makeRefreshTokenUseCase = () =>
  new RefreshTokenUseCase(
    makeRefreshTokenRepository(),
    new PasswordService(),
    new JwtService(),
  );

export const makeMeUseCase = () =>
  new MeUseCase(makeUserRepository(), new JwtService());
