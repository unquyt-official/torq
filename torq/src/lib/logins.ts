import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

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
  const { error } = await admin.auth.admin.updateUserById(userId, {
    email,
    email_confirm: true,
  });
  return error
    ? `Email saved, but their login email couldn't be updated: ${error.message}`
    : null;
}
