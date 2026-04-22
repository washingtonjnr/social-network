// src/lib/usecases/auth/login.usecase.ts
import { randomUUID } from "crypto";
import { type Either, left, right } from "@/src/lib/domain/shared/either";
import { ValidationError } from "@/src/lib/domain/shared/errors/validation.error";
import { type IUsecase } from "@/src/lib/domain/shared/contracts/i-usecase";
import { loginInputSchema } from "@/src/lib/domain/user/contracts/user-auth.dto";
import { type IUserRepository } from "@/src/lib/domain/user/contracts/i-user.repository";
import {
  type IRefreshTokenRepository,
  RefreshToken,
} from "@/src/lib/domain/user/contracts/i-refresh-token.repository";
import { type UserPublicDto } from "@/src/lib/domain/user/user.entity";
import { type JwtService } from "@/src/lib/infra/services/jwt/jwt.service";
import { type PasswordService } from "@/src/lib/infra/services/password/password.service";
import { tryCatch } from "@/src/lib/domain/shared/try-catch";

export interface LoginUseCaseResponse {
  user: UserPublicDto;
  accessToken: string;
  refreshToken: string;
}

export class LoginUseCase implements IUsecase<
  Either<ValidationError, LoginUseCaseResponse>
> {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly refreshTokenRepo: IRefreshTokenRepository,
    private readonly passwordService: PasswordService,
    private readonly jwtService: JwtService,
  ) {}

  async execute(
    input: unknown,
  ): Promise<Either<ValidationError, LoginUseCaseResponse>> {
    const parsed = loginInputSchema.safeParse(input);
    if (!parsed.success) {
      return left(new ValidationError(parsed.error.issues[0].message));
    }

    const { identifier, password } = parsed.data;

    const isEmail = identifier.includes("@");
    const user = isEmail
      ? await this.userRepo.findByEmail(identifier)
      : await this.userRepo.findByUsername(identifier);

    if (!user) {
      return left(new ValidationError("Credenciais inválidas."));
    }

    const passwordMatch = await this.passwordService.compare(
      password,
      user.passwordHash,
    );
    if (!passwordMatch) {
      return left(new ValidationError("Credenciais inválidas."));
    }

    const accessToken = await this.jwtService.sign({ sub: user.id }, "15m");

    const rawRefreshToken = randomUUID();
    const tokenHash = this.passwordService.hashToken(rawRefreshToken);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    const refreshTokenEntity = new RefreshToken(
      randomUUID(),
      user.id,
      tokenHash,
      expiresAt,
      false,
      new Date(),
    );

    const storeResult = await tryCatch(
      () => this.refreshTokenRepo.create(refreshTokenEntity),
      new ValidationError("Não foi possível criar sessão."),
    );

    if (storeResult.isLeft()) {
      return left(storeResult.value as ValidationError);
    }

    return right({
      user: user.toPublic(),
      accessToken,
      refreshToken: rawRefreshToken,
    });
  }
}
