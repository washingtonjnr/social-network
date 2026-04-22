// src/lib/infra/auth/jwt.service.test.ts
import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";

// JWT_SECRET must be set before importing the module
beforeAll(() => {
  vi.stubEnv("JWT_SECRET", "test-secret-key-for-unit-tests-minimum-length");
});

afterAll(() => {
  vi.unstubAllEnvs();
});

describe("JwtService", () => {
  it("sign returns a non-empty token string", async () => {
    const { JwtService } = await import("./jwt.service");
    const service = new JwtService();
    const token = await service.sign({ sub: "user-123" }, "15m");
    expect(typeof token).toBe("string");
    expect(token.length).toBeGreaterThan(0);
    expect(token.split(".")).toHaveLength(3); // JWT format: header.payload.signature
  });

  it("verify returns payload for a valid token", async () => {
    const { JwtService } = await import("./jwt.service");
    const service = new JwtService();
    const token = await service.sign({ sub: "user-123", role: "admin" }, "15m");
    const payload = await service.verify(token);
    expect(payload).not.toBeNull();
    expect(payload?.sub).toBe("user-123");
    expect(payload?.role).toBe("admin");
  });

  it("verify returns null for an invalid token", async () => {
    const { JwtService } = await import("./jwt.service");
    const service = new JwtService();
    const result = await service.verify("not.a.valid.jwt");
    expect(result).toBeNull();
  });

  it("verify returns null for an expired token", async () => {
    const { SignJWT } = await import("jose");
    const secret = new TextEncoder().encode("test-secret-key-for-unit-tests-minimum-length");
    // Build a token that expired 1 second ago
    const expiredToken = await new SignJWT({ sub: "user-123" })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime(Math.floor(Date.now() / 1000) - 1)
      .sign(secret);
    const { JwtService } = await import("./jwt.service");
    const service = new JwtService();
    const result = await service.verify(expiredToken);
    expect(result).toBeNull();
  });

  it("verify returns null for a tampered token", async () => {
    const { JwtService } = await import("./jwt.service");
    const service = new JwtService();
    const token = await service.sign({ sub: "user-123" }, "15m");
    const tampered = token.slice(0, -5) + "XXXXX";
    const result = await service.verify(tampered);
    expect(result).toBeNull();
  });

  it("verify returns null for an empty string", async () => {
    const { JwtService } = await import("./jwt.service");
    const service = new JwtService();
    const result = await service.verify("");
    expect(result).toBeNull();
  });
});
