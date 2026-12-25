"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireProfile } from "@/lib/auth";
import {
  fieldErrors,
  isUniqueViolation,
  optionalDate,
  optionalEnum,
  optionalNumber,
  optionalPhone,
  optionalText,
  parseDay,
  type FormState,
} from "@/lib/forms";
import { syncLoginEmail } from "@/lib/logins";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

const contact = {
  fullName: z.string().trim().min(2, "Enter your name").max(80),
  phone: optionalPhone(),
  email: z.email("Enter a valid email").trim().toLowerCase(), // also the login
};
const fitness = {
  gender: optionalEnum(["MALE", "FEMALE", "OTHER"]),
  dateOfBirth: optionalDate(),
  heightCm: optionalNumber(80, 250, "Height"),
  weightKg: optionalNumber(20, 300, "Weight"),
  goal: optionalEnum([
    "FAT_LOSS",
    "MUSCLE_GAIN",
    "STRENGTH",
    "ENDURANCE",
    "GENERAL_FITNESS",
  ]),
  dietPreference: optionalEnum([
    "VEG",
    "NON_VEG",
    "EGGETARIAN",
    "VEGAN",
    "JAIN",
  ]),
  healthNotes: optionalText(1000),
};

/**
 * Members and trainers edit THEIR OWN profile (always the signed-in person,
 * never an id from the form). Trainer, membership and status stay owner-only.
 */
export async function saveMyProfile(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const me = await requireProfile(["MEMBER", "TRAINER"]);
  const schema =
    me.role === "MEMBER"
      ? z.object({ ...contact, ...fitness })
      : z.object(contact);
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fieldErrors(parsed.error);
  const d = parsed.data as z.infer<
    z.ZodObject<typeof contact & typeof fitness>
  >;

  const data = {
    fullName: d.fullName,
    phone: d.phone ?? null,
    email: d.email,
    ...(me.role === "MEMBER" && {
      gender: d.gender ?? null,
      dateOfBirth: d.dateOfBirth ? parseDay(d.dateOfBirth) : null,
      heightCm: d.heightCm ?? null,
      weightKg: d.weightKg ?? null,
      goal: d.goal ?? null,
      dietPreference: d.dietPreference ?? null,
      healthNotes: d.healthNotes ?? null,
    }),
  };
  try {
    await prisma.profile.update({ where: { id: me.id }, data });
  } catch (e) {
    if (isUniqueViolation(e))
      return {
        fieldErrors: { email: ["Someone at your gym already uses this email"] },
      };
    throw e;
  }
  const warning =
    d.email !== me.email ? await syncLoginEmail(me.userId, d.email) : null;
  revalidatePath("/", "layout");
  return warning ? { error: warning } : { success: "Profile saved." };
}

const passwordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password"),
    next: z.string().min(8, "At least 8 characters").max(72),
    confirm: z.string(),
  })
  .refine((v) => v.next === v.confirm, {
    path: ["confirm"],
    message: "Passwords don't match",
  })
  .refine((v) => v.next !== v.current, {
    path: ["next"],
    message: "Choose a different password",
  });

/** Anyone signed in can change their password (re-checks the current one first). */
export async function changeMyPassword(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const me = await requireProfile();
  if (me.gym?.isDemo)
    return { error: "Passwords can't be changed in the demo." };
  const parsed = passwordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fieldErrors(parsed.error);
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user?.email) return { error: "Please log in again." };
  const check = await supabase.auth.signInWithPassword({
    email: auth.user.email,
    password: parsed.data.current,
  });
  if (check.error)
    return { fieldErrors: { current: ["Current password is incorrect"] } };
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.next,
  });
  if (error) return { error: `Couldn't change the password: ${error.message}` };
  return { success: "Password changed. Use the new one next time you log in." };
}
