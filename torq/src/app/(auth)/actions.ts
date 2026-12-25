"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { homePathFor } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { REFERRED_TRIAL_DAYS } from "@/lib/saas";
import { uniqueGymSlug } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";

export type FormState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

// ---------- Register a gym (creates the gym + its owner account) ----------

const registerSchema = z.object({
  gymName: z.string().trim().min(2, "Gym name is too short").max(80),
  city: z.string().trim().max(60).optional(),
  fullName: z.string().trim().min(2, "Please enter your name").max(80),
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9\s-]{10,15}$/, "Enter a valid phone number")
    .optional()
    .or(z.literal("")),
  email: z.email("Enter a valid email").trim().toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  ref: z.string().trim().max(120).optional(), // inviting gym's slug
});

export async function registerGym(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const { gymName, city, fullName, phone, email, password, ref } = parsed.data;

  const supabase = await createClient();
  const origin = (await headers()).get("origin") ?? "http://localhost:3000";
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${origin}/auth/confirm`,
    },
  });

  if (error) return { error: error.message };
  // When email confirmation is on, an existing email returns a user with no identities.
  if (!data.user || data.user.identities?.length === 0) {
    return {
      error: "An account with this email already exists. Please log in.",
    };
  }

  try {
    const slug = await uniqueGymSlug(city ? `${gymName} ${city}` : gymName);
    const referrer = ref
      ? await prisma.gym.findUnique({
          where: { slug: ref },
          select: { id: true, isDemo: true },
        })
      : null;
    const referredById = referrer && !referrer.isDemo ? referrer.id : null;
    await prisma.$transaction(async (tx) => {
      const gym = await tx.gym.create({
        data: {
          name: gymName,
          slug,
          city: city || null,
          phone: phone || null,
          ...(referredById
            ? {
                referredById,
                trialEndsAt: new Date(
                  Date.now() + REFERRED_TRIAL_DAYS * 86_400_000,
                ),
              }
            : {}),
        },
      });
      await tx.profile.create({
        data: {
          userId: data.user!.id,
          gymId: gym.id,
          role: "OWNER",
          fullName,
          email,
          phone: phone || null,
        },
      });
    });
  } catch (e) {
    console.error("registerGym: failed to create gym/profile", e);
    return {
      error: "Could not set up your gym. Please try again or contact support.",
    };
  }

  if (!data.session) {
    return {
      success: `Almost there! We sent a confirmation link to ${email}. Click it to activate your account.`,
    };
  }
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

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") {
      return {
        error:
          "Please confirm your email first. Check your inbox for the link.",
      };
    }
    return { error: "Incorrect email or password." };
  }

  const profile = await prisma.profile.findUnique({
    where: { userId: data.user.id },
    select: { role: true, isActive: true },
  });
  if (!profile || !profile.isActive) {
    await supabase.auth.signOut();
    return {
      error: "This account isn't linked to an active gym. Contact your gym.",
    };
  }

  redirect(homePathFor(profile.role));
}

// ---------- Log out ----------

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
