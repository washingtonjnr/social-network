// lib/domain/shared/errors/unauthorized.error.ts
import { AppError } from "./app-error";

export class UnauthorizedError<T> extends AppError {
  constructor(entity: new (...args: unknown[]) => T) {
    super(`Unauthorized access to ${entity.name}.`);
    this.name = "UnauthorizedError";
  }
}
