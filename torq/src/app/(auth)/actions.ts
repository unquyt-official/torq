"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { api, clearSession, setSession } from "@/lib/api";

export type FormState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

type Session = { token: string; home: string; notice?: string | null };

// ---------- Register a gym (creates the gym + its owner account) ----------

const registerSchema = z.object({
  gymName: z.string().trim().min(2, "Gym name is too short").max(80),
  city: z.string().trim().max(60).optional(),
  fullName: z.string().trim().min(2, "Please enter your name").max(80),
  phone: z.string().trim().max(20).optional(),
  email: z.email("Enter a valid email").trim().toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
  ref: z.string().trim().max(120).optional(), // inviting gym's slug
});

/** Creates the gym and its owner account, starts the free trial and signs in. */
export async function registerGym(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const res = await api<Session>("/v1/auth/register-gym", {
    as: "public",
    body: parsed.data,
    timeoutMs: 20_000,
  });
  if (!res.ok) return { error: res.error, fieldErrors: res.fields };
  await setSession(res.token);
  redirect("/owner");
}

// ---------- Log in ----------

const loginSchema = z.object({
  email: z.email("Enter a valid email").trim().toLowerCase(),
  password: z.string().min(1, "Enter your password"),
});

export async function login(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const res = await api<Session>("/v1/auth/login", {
    as: "public",
    body: parsed.data,
  });
  if (!res.ok) return { error: res.error };
  await setSession(res.token);
  redirect(res.home);
}

// ---------- Log out ----------

export async function logout() {
  // Cancel the session on the server too, so a copied or cached cookie stops
  // working. This signs the person out on their other devices as well.
  await api("/v1/auth/logout-all", { method: "POST", body: {} }).catch(
    () => null,
  );
  await clearSession();
  redirect("/login");
}
