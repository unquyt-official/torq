import "server-only";

import { createClient } from "@supabase/supabase-js";

/**
 * Supabase admin client (secret key). Used ONLY on the server to create and
 * manage login accounts for members and trainers. Never import in client code.
 *
 * Returns null if SUPABASE_SECRET_KEY isn't configured, so the app still runs;
 * portal-access features then show a setup message instead.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export const isAdminConfigured = () => Boolean(process.env.SUPABASE_SECRET_KEY);
