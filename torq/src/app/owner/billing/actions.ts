"use server";

import { revalidatePath } from "next/cache";

import { requireOwner } from "@/lib/owner";
import { prisma } from "@/lib/prisma";
import {
  cancelSubscription,
  createSubscription,
  RazorpayError,
} from "@/lib/razorpay";
import { isCycle, isPlanKey } from "@/lib/saas";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const LIVE = ["ACTIVE", "SCHEDULED", "PAST_DUE"];

/**
 * Starts (or switches) the gym's Torq subscription and returns Razorpay's
 * payment page. A new plan starts when the current trial or paid period ends.
 */
export async function startSubscription(
  plan: string,
  cycle: string,
): Promise<Result<{ url: string }>> {
  const { gymId } = await requireOwner();
  if (!isPlanKey(plan) || !isCycle(cycle))
    return { ok: false, error: "Pick a plan." };
  const gym = await prisma.gym.findUniqueOrThrow({ where: { id: gymId } });
  if (gym.isDemo)
    return {
      ok: false,
      error: "This is the demo gym, so billing is turned off.",
    };
  const now = Date.now();
  const paidUntil = gym.currentPeriodEnd?.getTime() ?? 0;
  const startAt = new Date(Math.max(gym.trialEndsAt.getTime(), paidUntil, now));
  try {
    const sub = await createSubscription({ gymId, plan, cycle, startAt });
    if (!sub.short_url)
      return { ok: false, error: "Razorpay didn't return a payment page." };
    // The old subscription keeps running until its paid period ends, then stops.
    if (gym.razorpaySubId && LIVE.includes(gym.subStatus))
      await cancelSubscription(gym.razorpaySubId, true).catch((e) =>
        console.error("cancel old subscription", e),
      );
    await prisma.gym.update({
      where: { id: gymId },
      data: {
        razorpaySubId: sub.id,
        ...(gym.subStatus === "ACTIVE" && paidUntil > now
          ? {} // keeps current access; the new plan applies from its first charge
          : { subStatus: "PENDING", saasPlan: plan, billingCycle: cycle }),
      },
    });
    revalidatePath("/owner/billing");
    return { ok: true, url: sub.short_url };
  } catch (e) {
    if (e instanceof RazorpayError) return { ok: false, error: e.message };
    console.error("startSubscription", e);
    return {
      ok: false,
      error: "Couldn't start the subscription. Please try again.",
    };
  }
}

/** Stops renewals; the gym keeps access until the end of what it paid for. */
export async function cancelMySubscription(): Promise<
  Result<{ message: string }>
> {
  const { gymId } = await requireOwner();
  const gym = await prisma.gym.findUniqueOrThrow({ where: { id: gymId } });
  if (!gym.razorpaySubId || !LIVE.includes(gym.subStatus))
    return { ok: false, error: "There's no active subscription to cancel." };
  try {
    await cancelSubscription(gym.razorpaySubId, true);
  } catch (e) {
    if (e instanceof RazorpayError) return { ok: false, error: e.message };
    throw e;
  }
  await prisma.gym.update({
    where: { id: gymId },
    data: { subStatus: "CANCELLED" },
  });
  revalidatePath("/owner/billing");
  return {
    ok: true,
    message:
      "Subscription cancelled. Torq keeps working until your paid period ends.",
  };
}
