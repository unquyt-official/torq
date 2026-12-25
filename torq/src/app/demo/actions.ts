"use server";

import { redirect } from "next/navigation";

import { homePathFor } from "@/lib/auth";
import {
  DEMO_ACCOUNTS,
  demoPassword,
  ensureDemoGym,
  type DemoRole,
} from "@/lib/demo";
import { createClient } from "@/lib/supabase/server";

/** One-click login to the demo gym as its owner, trainer or member. */
export async function demoLogin(role: DemoRole): Promise<{ error: string }> {
  const acc = DEMO_ACCOUNTS[role];
  const password = demoPassword();
  if (!acc || !password)
    return { error: "The demo isn't available right now." };
  try {
    await ensureDemoGym();
  } catch (e) {
    console.error("demo setup", e);
    return {
      error: "The demo isn't available right now. Please try again later.",
    };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: acc.email,
    password,
  });
  if (error) {
    console.error("demo login", error.message);
    return { error: "Couldn't open the demo. Please try again." };
  }
  redirect(homePathFor(role));
}
