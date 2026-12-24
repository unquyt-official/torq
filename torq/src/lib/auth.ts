import "server-only";

import { cache } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

/**
 * Data Access Layer: the ONLY place pages and actions should get the current
 * user from. Every portal page calls requireProfile() with the roles allowed.
 */

/**
 * The signed-in user's id for this request, or null.
 *
 * getClaims() verifies the session JWT's signature locally (this project signs
 * with asymmetric ES256 keys; the public keys are fetched once and cached), so
 * no round-trip to Supabase Auth is needed on every page. Deactivated people
 * are still locked out immediately via Profile.isActive in requireProfile().
 */
export const getAuthUser = cache(async () => {
  // Session checks compare token expiry with the current time (Date.now()).
  // Tell Next.js this is per-request I/O so it is never baked into a prerender.
  await io();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (error || !sub) return null;
  return { id: sub };
});

/** The Torq profile (with gym) for the signed-in user, or null. */
export const getCurrentProfile = cache(async () => {
  const user = await getAuthUser();
  if (!user) return null;
  return prisma.profile.findUnique({
    where: { userId: user.id },
    include: { gym: true },
  });
});

export type CurrentProfile = NonNullable<
  Awaited<ReturnType<typeof getCurrentProfile>>
>;

/** Where each role lands after login. */
export function homePathFor(role: Role): string {
  switch (role) {
    case "OWNER":
    case "PLATFORM_ADMIN":
      return "/owner";
    case "TRAINER":
      return "/trainer";
    case "MEMBER":
      return "/member";
  }
}

/**
 * Require a signed-in, active user. If `roles` is given, users with other
 * roles are sent to their own portal instead.
 */
export async function requireProfile(roles?: Role[]): Promise<CurrentProfile> {
  const profile = await getCurrentProfile();
  if (!profile || !profile.isActive) redirect("/login");
  if (roles && !roles.includes(profile.role))
    redirect(homePathFor(profile.role));
  return profile;
}
