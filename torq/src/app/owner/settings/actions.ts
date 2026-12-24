"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  fieldErrors,
  isUniqueViolation,
  optionalPhone,
  optionalText,
  type FormState,
} from "@/lib/forms";
import { syncLoginEmail } from "@/lib/logins";
import { requireOwner } from "@/lib/owner";
import { prisma } from "@/lib/prisma";

const gymSchema = z.object({
  name: z.string().trim().min(2, "Gym name is too short").max(80),
  city: optionalText(60),
  phone: optionalPhone(),
  address: optionalText(200),
});

export async function saveGym(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { gymId } = await requireOwner();
  const parsed = gymSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fieldErrors(parsed.error);
  const { name, city, phone, address } = parsed.data;
  await prisma.gym.update({
    where: { id: gymId },
    data: {
      name,
      city: city ?? null,
      phone: phone ?? null,
      address: address ?? null,
    },
  });
  revalidatePath("/", "layout"); // gym name shows in every header
  return { success: "Gym details saved." };
}

const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name").max(80),
  phone: optionalPhone(),
  email: z.email("Enter a valid email").trim().toLowerCase(),
});

export async function saveOwnerProfile(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { owner } = await requireOwner();
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fieldErrors(parsed.error);
  const { fullName, phone, email } = parsed.data;
  try {
    await prisma.profile.update({
      where: { id: owner.id },
      data: { fullName, phone: phone ?? null, email },
    });
  } catch (e) {
    if (isUniqueViolation(e))
      return {
        fieldErrors: { email: ["Someone at your gym already uses this email"] },
      };
    throw e;
  }
  // Your email is also your login: keep Supabase Auth in sync.
  const warning =
    email !== owner.email ? await syncLoginEmail(owner.userId, email) : null;
  revalidatePath("/", "layout");
  return warning ? { error: warning } : { success: "Your profile is saved." };
}
