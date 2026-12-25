import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE } from "@/lib/session";

const COOKIE_ATTRS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

/**
 * Ends the browser's session and opens the login page. Used when the server
 * no longer accepts the session (logged out elsewhere, password changed,
 * account deactivated) and when a closed-and-reopened tab must log in again.
 * With ?revoke=1 the session is also cancelled on the UnQuyt API.
 */
export async function GET(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const base = process.env.API_URL?.replace(/\/$/, "");
  if (token && base && request.nextUrl.searchParams.get("revoke") === "1") {
    await fetch(`${base}/v1/auth/logout-all`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: "{}",
      signal: AbortSignal.timeout(8000),
    }).catch(() => null);
  }
  const target = request.nextUrl.clone();
  target.pathname = "/login";
  target.search = "?signedout=1"; // the proxy won't bounce this back into the app
  const res = NextResponse.redirect(target);
  res.cookies.set(SESSION_COOKIE, "", { ...COOKIE_ATTRS, maxAge: 0 });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
