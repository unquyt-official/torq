import "server-only";

import { notFound } from "next/navigation";

import { requireProfile } from "@/lib/auth";

/** Torq staff are listed by login email in PLATFORM_ADMIN_EMAILS (comma-separated). */
export function isPlatformAdminEmail(email?: string | null) {
  const list = (process.env.PLATFORM_ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return !!email && list.includes(email.toLowerCase());
}

/** Anyone else gets a plain 404, so the page's existence isn't revealed. */
export async function requirePlatformAdmin() {
  const me = await requireProfile();
  if (!isPlatformAdminEmail(me.email)) notFound();
  return me;
}
