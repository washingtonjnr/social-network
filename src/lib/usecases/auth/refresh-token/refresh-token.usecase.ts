// src/lib/usecases/auth/refresh-token.usecase.ts
import { randomUUID } from "crypto";
import { type Either, left, right } from "@/src/lib/domain/shared/either";
import { UnauthorizedError } from "@/src/lib/domain/shared/errors/unauthorized.error";
import { type IUsecase } from "@/src/lib/domain/shared/contracts/i-usecase";
import { refreshTokenInputSchema } from "@/src/lib/domain/user/contracts/user-auth.dto";
import {
  type IRefreshTokenRepository,
  RefreshToken,
} from "@/src/lib/domain/user/contracts/i-refresh-token.repository";
import { User } from "@/src/lib/domain/user/user.entity";
import { type JwtService } from "@/src/lib/infra/services/jwt/jwt.service";
import { type PasswordService } from "@/src/lib/infra/services/password/password.service";

export interface RefreshTokenUseCaseResponse {
  accessToken: string;
  refreshToken: string;
}

export class RefreshTokenUseCase implements IUsecase<
  Either<UnauthorizedError<User>, RefreshTokenUseCaseResponse>
> {
  constructor(
    private readonly refreshTokenRepo: IRefreshTokenRepository,
    private readonly passwordService: PasswordService,
    private readonly jwtService: JwtService,
  ) {}

  async execute(
    input: unknown,
  ): Promise<Either<UnauthorizedError<User>, RefreshTokenUseCaseResponse>> {
    const parsed = refreshTokenInputSchema.safeParse(input);
    if (!parsed.success) {
      return left(new UnauthorizedError(User));
    }

    const { refreshToken: rawToken } = parsed.data;
    const tokenHash = this.passwordService.hashToken(rawToken);
    const record = await this.refreshTokenRepo.findByTokenHash(tokenHash);

    if (!record || record.revoked || record.expiresAt < new Date()) {
      return left(new UnauthorizedError(User));
    }

    await this.refreshTokenRepo.revoke(record.id);

    const newRawToken = randomUUID();
    const newTokenHash = this.passwordService.hashToken(newRawToken);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    const newRefreshToken = new RefreshToken(
      randomUUID(),
      record.userId,
      newTokenHash,
      expiresAt,
      false,
      new Date(),
    );

    await this.refreshTokenRepo.create(newRefreshToken);

    const accessToken = await this.jwtService.sign(
      { sub: record.userId },
      "15m",
    );

    return right({ accessToken, refreshToken: newRawToken });
  }
}
