// src/lib/usecases/auth/me.usecase.ts
import { type Either, left, right } from "@/src/lib/domain/shared/either";
import { UnauthorizedError } from "@/src/lib/domain/shared/errors/unauthorized.error";
import { NotFoundError } from "@/src/lib/domain/shared/errors/not-found.error";
import { type AppError } from "@/src/lib/domain/shared/errors/app-error";
import { type IUsecase } from "@/src/lib/domain/shared/contracts/i-usecase";
import { type IUserRepository } from "@/src/lib/domain/user/contracts/i-user.repository";
import { User, type UserPublicDto } from "@/src/lib/domain/user/user.entity";
import { type JwtService } from "@/src/lib/infra/services/jwt/jwt.service";

export type MeUseCaseResponse = UserPublicDto;

export class MeUseCase implements IUsecase<
  Either<AppError, MeUseCaseResponse>
> {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly jwtService: JwtService,
  ) {}

  async execute(input: unknown): Promise<Either<AppError, MeUseCaseResponse>> {
    if (
      typeof input !== "object" ||
      input === null ||
      !("accessToken" in input) ||
      typeof (input as Record<string, unknown>).accessToken !== "string"
    ) {
      return left(new UnauthorizedError(User));
    }

    const { accessToken } = input as { accessToken: string };
    const payload = await this.jwtService.verify(accessToken);

    if (!payload || typeof payload.sub !== "string") {
      return left(new UnauthorizedError(User));
    }

    const user = await this.userRepo.findById(payload.sub);
    if (!user) {
      return left(new NotFoundError(User));
    }

    return right(user.toPublic());
  }
}
