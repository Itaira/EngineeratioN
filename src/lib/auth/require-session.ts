import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySessionToken } from "./session";

/**
 * Call first in every Server Action and every non-cron route handler: the proxy is only a
 * convenience redirect, this is the real check. Throws Error('unauthorized') without a valid cookie.
 */
export async function requireSession(): Promise<void> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await verifySessionToken(token, process.env.SESSION_SECRET))) throw new Error("unauthorized");
}
