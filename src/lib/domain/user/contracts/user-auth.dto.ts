// src/lib/domain/user/contracts/user-auth.dto.ts
import { z } from "zod";

export const loginInputSchema = z.object({
  identifier: z.string().min(1, "Identificador é obrigatório."),
  password: z.string().min(6, "Senha deve ter no mínimo 6 caracteres."),
});

export type LoginInput = z.infer<typeof loginInputSchema>;

export const refreshTokenInputSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token é obrigatório."),
});

export type RefreshTokenInput = z.infer<typeof refreshTokenInputSchema>;
