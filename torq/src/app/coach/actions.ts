"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireProfile } from "@/lib/auth";
import { fieldErrors, optionalNumber, type FormState } from "@/lib/forms";
import { notify } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";

/**
 * Trainers may coach only their own assigned clients; owners any member of
 * their gym. Returns the member or null.
 */
async function coachable(memberId: unknown) {
  const coach = await requireProfile(["TRAINER", "OWNER", "PLATFORM_ADMIN"]);
  const id = z.uuid().safeParse(memberId);
  if (!id.success || !coach.gymId) return null;
  return prisma.profile
    .findFirst({
      where: {
        id: id.data,
        gymId: coach.gymId,
        role: "MEMBER",
        ...(coach.role === "TRAINER" ? { trainerId: coach.id } : {}),
      },
      select: { id: true, gymId: true },
    })
    .then((m) =>
      m ? { ...m, coachName: coach.fullName.split(" ")[0] } : null,
    );
}

function revalidateMember(id: string) {
  revalidatePath(`/trainer/clients/${id}`);
  revalidatePath("/trainer");
  revalidatePath(`/owner/members/${id}`);
  revalidatePath("/member", "layout");
}

const goalsSchema = z.object({
  calorieGoal: optionalNumber(800, 6000, "Calories"),
  proteinGoalG: optionalNumber(20, 400, "Protein"),
  waterGoalMl: optionalNumber(500, 8000, "Water"),
  stepGoal: optionalNumber(1000, 50000, "Steps"),
});

export async function saveGoals(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const member = await coachable(formData.get("memberId"));
  if (!member) return { error: "You can't set goals for this member." };
  const parsed = goalsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fieldErrors(parsed.error);
  const r = (n: number | undefined) => (n == null ? null : Math.round(n));
  await prisma.profile.update({
    where: { id: member.id },
    data: {
      calorieGoal: r(parsed.data.calorieGoal),
      proteinGoalG: r(parsed.data.proteinGoalG),
      waterGoalMl: r(parsed.data.waterGoalMl),
      stepGoal: r(parsed.data.stepGoal),
    },
  });
  await notify({
    recipientId: member.id,
    gymId: member.gymId!,
    kind: "goals_updated",
    title: "Your daily goals were updated 🎯",
    body: `${member.coachName} tuned your targets. Check today's rings.`,
    href: "/member",
  });
  revalidateMember(member.id);
  return { success: "Goals saved. The member sees them right away." };
}

const noteSchema = z.object({
  note: z.string().trim().max(500, "Keep it under 500 characters"),
});

export async function saveCoachNote(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const member = await coachable(formData.get("memberId"));
  if (!member) return { error: "You can't message this member." };
  const parsed = noteSchema.safeParse({ note: formData.get("note") ?? "" });
  if (!parsed.success) return fieldErrors(parsed.error);
  const note = parsed.data.note || null;
  await prisma.profile.update({
    where: { id: member.id },
    data: { coachNote: note, coachNoteAt: note ? new Date() : null },
  });
  if (note)
    await notify({
      recipientId: member.id,
      gymId: member.gymId!,
      kind: "coach_note",
      title: `New note from ${member.coachName} 💬`,
      body: note.length > 120 ? `${note.slice(0, 117)}…` : note,
      href: "/member",
    });
  revalidateMember(member.id);
  return {
    success: note ? "Note posted on their home screen." : "Note cleared.",
  };
}
