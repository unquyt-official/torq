import "server-only";

import { isDemoEmail } from "@/lib/demo";
import { createAdminClient } from "@/lib/supabase/admin";

/** Demo logins are shared by every visitor and must never change. */
async function isDemoLogin(
  admin: NonNullable<ReturnType<typeof createAdminClient>>,
  userId: string,
) {
  const { data } = await admin.auth.admin.getUserById(userId);
  return isDemoEmail(data.user?.email);
}

/** Delete a person's Supabase login (used when their profile is deleted). */
export async function deleteLogin(userId: string | null): Promise<void> {
  if (!userId) return;
  const admin = createAdminClient();
  if (!admin) {
    console.warn(
      "deleteLogin: SUPABASE_SECRET_KEY missing; auth user left behind",
      userId,
    );
    return;
  }
  if (await isDemoLogin(admin, userId)) return;
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error && !error.message.toLowerCase().includes("not found")) {
    console.error("deleteLogin failed", userId, error.message);
  }
}

/** If someone with a login changes email, keep their login email in sync. */
export async function syncLoginEmail(
  userId: string | null,
  email: string | null,
): Promise<string | null> {
  if (!userId || !email) return null;
  const admin = createAdminClient();
  if (!admin)
    return "Email saved, but their login email couldn't be updated (secret key missing).";
  if (await isDemoLogin(admin, userId))
    return "Email saved, but login emails can't change in the demo.";
  const { error } = await admin.auth.admin.updateUserById(userId, {
    email,
    email_confirm: true,
  });
  return error
    ? `Email saved, but their login email couldn't be updated: ${error.message}`
    : null;
}
