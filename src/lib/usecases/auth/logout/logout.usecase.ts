// src/lib/usecases/auth/logout.usecase.ts
import { type IUsecase } from "@/src/lib/domain/shared/contracts/i-usecase";
import { type Either, right } from "@/src/lib/domain/shared/either";
import { type UnauthorizedError } from "@/src/lib/domain/shared/errors/unauthorized.error";
import { type IRefreshTokenRepository } from "@/src/lib/domain/user/contracts/i-refresh-token.repository";
import { User } from "@/src/lib/domain/user/user.entity";
import { type PasswordService } from "@/src/lib/infra/services/password/password.service";

export class LogoutUseCase implements IUsecase<
  Either<UnauthorizedError<User>, undefined>
> {
  constructor(
    private readonly refreshTokenRepo: IRefreshTokenRepository,
    private readonly passwordService: PasswordService,
  ) {}

  async execute(
    input: unknown,
  ): Promise<Either<UnauthorizedError<User>, undefined>> {
    if (
      typeof input !== "object" ||
      input === null ||
      !("refreshToken" in input) ||
      typeof (input as Record<string, unknown>).refreshToken !== "string"
    ) {
      return right(undefined);
    }

    const rawToken = (input as { refreshToken: string }).refreshToken;
    const tokenHash = this.passwordService.hashToken(rawToken);
    const record = await this.refreshTokenRepo.findByTokenHash(tokenHash);

    if (!record || record.revoked) {
      return right(undefined);
    }

    await this.refreshTokenRepo.revoke(record.id);

    return right(undefined);
  }
}
