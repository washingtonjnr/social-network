// lib/domain/shared/errors/not-found.error.ts
import { AppError } from "./app-error";

export class NotFoundError<T> extends AppError {
  constructor(entity: new (...args: unknown[]) => T) {
    super(`${entity.name} not found.`);
    this.name = "NotFoundError";
  }
}
