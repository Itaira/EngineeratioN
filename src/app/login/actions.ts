"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { he } from "@/i18n/he";
import { attemptLogin } from "@/lib/auth/login";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "@/lib/auth/session";
import { getStore } from "@/lib/store";

export type LoginState = { error: string } | undefined;

/** Same message for a wrong passcode and for a lockout, so the page never confirms a lockout. */
const WRONG = he.login.wrong;

// Login and logout are the only actions that run without a session, so they do not call requireSession().

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const input = formData.get("passcode");
  if (typeof input !== "string") return { error: WRONG };
  const result = await attemptLogin(getStore(), input, process.env, new Date());
  if (!result.ok) return { error: WRONG };

  (await cookies()).set(SESSION_COOKIE, result.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  redirect("/");
}

export async function logout(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
