"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import {
  fieldErrors,
  isUniqueViolation,
  optionalDate,
  optionalEmail,
  optionalEnum,
  optionalNumber,
  optionalPhone,
  optionalText,
  optionalUuid,
  parseDay,
  type FormState,
} from "@/lib/forms";
import { deleteLogin, syncLoginEmail } from "@/lib/logins";
import { membershipEndDate } from "@/lib/membership";
import { requireOwner } from "@/lib/owner";
import { notify } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";

const memberSchema = z.object({
  id: optionalUuid(),
  fullName: z.string().trim().min(2, "Enter the member's name").max(80),
  phone: optionalPhone(),
  email: optionalEmail(),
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
  trainerId: optionalUuid(),
  healthNotes: optionalText(1000),
  // Only on "Add member": optionally start a membership straight away.
  planId: optionalUuid(),
  startDate: optionalDate(),
});

/** Tell a trainer they have a new client. */
async function notifyNewClient(
  gymId: string,
  trainerId: string,
  member: { id: string; fullName: string },
) {
  await notify({
    recipientId: trainerId,
    gymId,
    kind: "new_client",
    title: `New client: ${member.fullName} 👋`,
    body: "Say hello and set their daily goals.",
    href: `/trainer/clients/${member.id}`,
  });
}

export async function saveMember(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { gymId } = await requireOwner();
  const parsed = memberSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fieldErrors(parsed.error);
  const { id, planId, startDate, dateOfBirth, ...rest } = parsed.data;

  // The trainer must belong to this gym.
  if (rest.trainerId) {
    const ok = await prisma.profile.count({
      where: { id: rest.trainerId, gymId, role: "TRAINER" },
    });
    if (!ok)
      return { fieldErrors: { trainerId: ["Pick a trainer from your gym"] } };
  }

  const data = {
    fullName: rest.fullName,
    phone: rest.phone ?? null,
    email: rest.email ?? null,
    gender: rest.gender ?? null,
    dateOfBirth: dateOfBirth ? parseDay(dateOfBirth) : null,
    heightCm: rest.heightCm ?? null,
    weightKg: rest.weightKg ?? null,
    goal: rest.goal ?? null,
    dietPreference: rest.dietPreference ?? null,
    trainerId: rest.trainerId ?? null,
    healthNotes: rest.healthNotes ?? null,
  };

  try {
    if (id) {
      const existing = await prisma.profile.findFirst({
        where: { id, gymId, role: "MEMBER" },
      });
      if (!existing) return { error: "Member not found." };
      await prisma.profile.update({ where: { id }, data });
      if (data.trainerId && data.trainerId !== existing.trainerId)
        await notifyNewClient(gymId, data.trainerId, {
          id,
          fullName: data.fullName,
        });
      const warning =
        existing.email !== data.email
          ? await syncLoginEmail(existing.userId, data.email)
          : null;
      revalidatePath("/owner/members");
      revalidatePath(`/owner/members/${id}`);
      return warning ? { error: warning } : { success: "Member saved." };
    }

    let plan = null;
    if (planId) {
      plan = await prisma.membershipPlan.findFirst({
        where: { id: planId, gymId },
      });
      if (!plan)
        return { fieldErrors: { planId: ["Pick a plan from your gym"] } };
      if (!startDate)
        return { fieldErrors: { startDate: ["Pick a start date"] } };
    }

    const member = await prisma.$transaction(async (tx) => {
      const m = await tx.profile.create({
        data: { ...data, gymId, role: "MEMBER" },
      });
      if (plan && startDate) {
        const start = parseDay(startDate);
        await tx.membership.create({
          data: {
            gymId,
            memberId: m.id,
            planId: plan.id,
            startDate: start,
            endDate: membershipEndDate(start, plan.durationMonths),
          },
        });
      }
      return m;
    });
    if (data.trainerId) await notifyNewClient(gymId, data.trainerId, member);
    revalidatePath("/owner/members");
    redirect(`/owner/members/${member.id}`);
  } catch (e) {
    if (isUniqueViolation(e)) {
      return {
        fieldErrors: { email: ["Someone at your gym already uses this email"] },
      };
    }
    throw e; // includes Next.js redirect signal
  }
}

export async function deleteMember(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { gymId } = await requireOwner();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { error: "Invalid member." };
  const member = await prisma.profile.findFirst({
    where: { id: id.data, gymId, role: "MEMBER" },
  });
  if (!member) return { error: "Member not found." };

  await prisma.profile.delete({ where: { id: member.id } }); // memberships cascade
  await deleteLogin(member.userId);
  revalidatePath("/owner/members");
  redirect("/owner/members");
}

// ---------- Memberships ----------

const membershipSchema = z.object({
  memberId: z.uuid(),
  planId: z.uuid("Pick a plan"),
  startDate: z.iso.date("Pick a start date"),
});

export async function addMembership(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { gymId } = await requireOwner();
  const parsed = membershipSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fieldErrors(parsed.error);
  const { memberId, planId, startDate } = parsed.data;

  const [member, plan] = await Promise.all([
    prisma.profile.findFirst({
      where: { id: memberId, gymId, role: "MEMBER" },
    }),
    prisma.membershipPlan.findFirst({ where: { id: planId, gymId } }),
  ]);
  if (!member) return { error: "Member not found." };
  if (!plan) return { fieldErrors: { planId: ["Pick a plan from your gym"] } };

  const start = parseDay(startDate);
  const end = membershipEndDate(start, plan.durationMonths);
  await prisma.membership.create({
    data: { gymId, memberId, planId, startDate: start, endDate: end },
  });
  revalidatePath(`/owner/members/${memberId}`);
  revalidatePath("/owner/members");
  return { success: `${plan.name} membership added.` };
}

export async function cancelMembership(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { gymId } = await requireOwner();
  const id = z.uuid().safeParse(formData.get("membershipId"));
  if (!id.success) return { error: "Invalid membership." };
  const m = await prisma.membership.findFirst({
    where: { id: id.data, gymId },
  });
  if (!m) return { error: "Membership not found." };

  await prisma.membership.update({
    where: { id: m.id },
    data: { status: "CANCELLED" },
  });
  revalidatePath(`/owner/members/${m.memberId}`);
  revalidatePath("/owner/members");
  return { success: "Membership cancelled." };
}
