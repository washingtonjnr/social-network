// src/lib/infra/auth/password.service.ts
import { createHash } from "crypto";
import bcrypt from "bcrypt";

const BCRYPT_COST = 12;

export class PasswordService {
  async hash(password: string): Promise<string> {
    return bcrypt.hash(password, BCRYPT_COST);
  }

  async compare(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  /**
   * Deterministic SHA-256 hash for refresh tokens.
   * Used for DB lookup — bcrypt cannot be used here because its random salt
   * produces a different hash each time, making DB lookups impossible.
   */
  hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }
}
