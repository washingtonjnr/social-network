// src/app/(auth)/login/actions.ts
"use server";

import { cookies } from "next/headers";
import { ok, fail } from "@/src/lib/domain/shared/action-result";
import { type ActionResult } from "@/src/lib/domain/shared/action-result";
import { type UserPublicDto } from "@/src/lib/domain/user/user.entity";
import {
  makeLoginUseCase,
  makeLogoutUseCase,
} from "@/src/lib/infra/factories/user/user.factory";

export async function loginAction(
  input: unknown,
): Promise<ActionResult<UserPublicDto>> {
  const result = await makeLoginUseCase().execute(input);
  if (result.isLeft()) return fail(result.value);

  const cookieStore = await cookies();

  cookieStore.set("access_token", result.value.accessToken, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    maxAge: 900,
    path: "/",
  });

  cookieStore.set("refresh_token", result.value.refreshToken, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    maxAge: 604800,
    path: "/",
  });

  return ok(result.value.user);
}

export async function logoutAction(): Promise<ActionResult<undefined>> {
  const cookieStore = await cookies();
  const rawRefreshToken = cookieStore.get("refresh_token")?.value;

  await makeLogoutUseCase().execute({ refreshToken: rawRefreshToken ?? "" });

  cookieStore.delete("access_token");
  cookieStore.delete("refresh_token");

  return ok(undefined);
}
