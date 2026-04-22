// lib/domain/shared/try-catch.ts
import { type Either, left, right } from "./either";
import { type AppError } from "./errors/app-error";

export async function tryCatch<T>(
  fn: () => Promise<T>,
  error: AppError,
): Promise<Either<AppError, T>> {
  try {
    return right(await fn());
  } catch {
    return left(error);
  }
}
