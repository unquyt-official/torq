"use server";

import { revalidatePath } from "next/cache";

import { resetDemoGym } from "@/lib/demo";
import { requirePlatformAdmin } from "@/lib/platform-admin";
import { prisma } from "@/lib/prisma";

type Result = { ok: true; message: string } | { ok: false; error: string };

export async function adminResetDemo(): Promise<Result> {
  await requirePlatformAdmin();
  try {
    await resetDemoGym();
  } catch (e) {
    console.error("reset demo", e);
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Reset failed.",
    };
  }
  revalidatePath("/admin");
  return { ok: true, message: "Demo gym rebuilt." };
}

/** After refunding the referrer one month in Razorpay, clear it from the to-do list. */
export async function markReferralRefunded(gymId: string): Promise<Result> {
  await requirePlatformAdmin();
  const res = await prisma.gym.updateMany({
    where: { id: gymId, referralRewardDue: true },
    data: { referralRewardDue: false },
  });
  revalidatePath("/admin");
  return res.count
    ? { ok: true, message: "Marked as refunded." }
    : { ok: false, error: "Nothing to mark." };
}
