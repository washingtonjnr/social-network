// src/lib/infra/auth/jwt.service.ts
import { SignJWT, jwtVerify } from "jose";
import { env } from "@/src/config/env";

const encodedSecret = new TextEncoder().encode(env.JWT_SECRET);

export class JwtService {
  async sign(
    payload: Record<string, unknown>,
    expiresIn: string,
  ): Promise<string> {
    return new SignJWT(payload)
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime(expiresIn)
      .sign(encodedSecret);
  }

  async verify(token: string): Promise<Record<string, unknown> | null> {
    try {
      const { payload } = await jwtVerify(token, encodedSecret);
      return payload as Record<string, unknown>;
    } catch {
      return null;
    }
  }
}
