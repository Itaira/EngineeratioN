import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";

// The passcode gate. Verifies the cookie only (no store access). Server Actions and route
// handlers still call requireSession() themselves; see docs/auth.md.

const isCron = (path: string) => path === "/api/cron" || path.startsWith("/api/cron/");
const isLogin = (path: string) => path === "/login" || path === "/login/";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isCron(pathname)) return NextResponse.next(); // the route checks its own bearer secret

  const signedIn = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value, process.env.SESSION_SECRET);

  if (isLogin(pathname)) {
    return signedIn ? NextResponse.redirect(new URL("/", request.url)) : NextResponse.next();
  }
  if (signedIn) return NextResponse.next();
  if (pathname === "/api" || pathname.startsWith("/api/")) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/login", request.url));
}

// Static assets never run the proxy: /_next/*, /favicon.ico, /manifest.webmanifest, /sw.js, /icons/*.
export const config = {
  matcher: ["/((?!_next/|favicon\\.ico$|manifest\\.webmanifest$|sw\\.js$|icons/).*)"],
};
