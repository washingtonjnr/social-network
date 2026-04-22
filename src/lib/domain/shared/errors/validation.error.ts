// lib/domain/shared/errors/validation.error.ts
import { AppError } from "./app-error";

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}
