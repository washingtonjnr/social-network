// src/lib/infra/auth/password.service.test.ts
import { describe, it, expect } from "vitest";
import { PasswordService } from "./password.service";

describe("PasswordService", () => {
  const service = new PasswordService();

  it("hash returns a non-empty string different from the input", async () => {
    const hashed = await service.hash("my-password");
    expect(typeof hashed).toBe("string");
    expect(hashed).not.toBe("my-password");
    expect(hashed.length).toBeGreaterThan(0);
  });

  it("hash produces bcrypt hash (starts with $2b$)", async () => {
    const hashed = await service.hash("my-password");
    expect(hashed.startsWith("$2b$")).toBe(true);
  });

  it("compare returns true when password matches hash", async () => {
    const hashed = await service.hash("correct-password");
    const result = await service.compare("correct-password", hashed);
    expect(result).toBe(true);
  });

  it("compare returns false when password does not match hash", async () => {
    const hashed = await service.hash("correct-password");
    const result = await service.compare("wrong-password", hashed);
    expect(result).toBe(false);
  });

  it("two hashes of the same password are different (salted)", async () => {
    const hash1 = await service.hash("same-password");
    const hash2 = await service.hash("same-password");
    expect(hash1).not.toBe(hash2);
  });
}, 30000);
