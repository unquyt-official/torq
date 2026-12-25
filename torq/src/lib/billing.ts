import "server-only";

import { prisma } from "@/lib/prisma";
import { notify } from "@/lib/notifications";
import type { RzpSubscription } from "@/lib/razorpay";
import { isCycle, isPlanKey, planInfo, gymAccess } from "@/lib/saas";

const fromUnix = (s?: number | null) => (s ? new Date(s * 1000) : null);

async function tellOwners(
  gymId: string,
  title: string,
  body: string,
  key?: string,
) {
  const owners = await prisma.profile.findMany({
    where: { gymId, role: "OWNER" },
    select: { id: true },
  });
  await notify(
    ...owners.map((o) => ({
      recipientId: o.id,
      gymId,
      kind: "billing" as const,
      title,
      body,
      href: "/owner/billing",
      key,
    })),
  );
}

/**
 * The referring gym earns a free month when a gym it referred pays for the first time.
 * Still on trial or not paying → the trial is extended by 30 days automatically.
 * Already paying → flagged for Torq to refund one month by hand (shown on /admin).
 */
async function rewardReferrer(gymId: string) {
  const gym = await prisma.gym.findUnique({ where: { id: gymId } });
  if (!gym?.referredById || gym.referralRewardAt) return;
  const ref = await prisma.gym.findUnique({ where: { id: gym.referredById } });
  if (!ref) return;
  const paying = ref.subStatus === "ACTIVE" || ref.subStatus === "PAST_DUE";
  const base = Math.max(ref.trialEndsAt.getTime(), Date.now());
  await prisma.$transaction([
    prisma.gym.update({
      where: { id: gymId },
      data: { referralRewardAt: new Date(), referralRewardDue: paying },
    }),
    ...(paying
      ? []
      : [
          prisma.gym.update({
            where: { id: ref.id },
            data: { trialEndsAt: new Date(base + 30 * 86_400_000) },
          }),
        ]),
  ]);
  await tellOwners(
    ref.id,
    "🎁 You earned a free month",
    paying
      ? `${gym.name} joined Torq with your invite. We'll refund one month of your subscription.`
      : `${gym.name} joined Torq with your invite. Your free period was extended by 30 days.`,
    `ref-reward-${gymId}`,
  );
}

type WebhookEvent = {
  event: string;
  payload: {
    subscription?: { entity: RzpSubscription & { plan_id?: string } };
    payment?: { entity: { id: string; amount: number } };
  };
};

/** Applies one Razorpay webhook event. Safe to receive the same event twice. */
export async function applyRazorpayEvent(evt: WebhookEvent) {
  const sub = evt.payload.subscription?.entity;
  if (!sub) return "ignored";
  const gym = await prisma.gym.findFirst({
    where: {
      OR: [
        { razorpaySubId: sub.id },
        ...(sub.notes?.gymId ? [{ id: sub.notes.gymId }] : []),
      ],
    },
  });
  if (!gym) return "unknown gym";
  // Only the gym's current subscription may change its state.
  if (gym.razorpaySubId && gym.razorpaySubId !== sub.id)
    return "stale subscription";

  const plan = isPlanKey(sub.notes?.plan) ? sub.notes.plan : gym.saasPlan;
  const cycle = isCycle(sub.notes?.cycle) ? sub.notes.cycle : gym.billingCycle;
  const periodEnd = fromUnix(sub.current_end);

  switch (evt.event) {
    case "subscription.authenticated":
      if (gym.subStatus === "PENDING" || gym.subStatus === "TRIAL")
        await prisma.gym.update({
          where: { id: gym.id },
          data: {
            subStatus: "SCHEDULED",
            razorpaySubId: sub.id,
            saasPlan: plan,
            billingCycle: cycle,
          },
        });
      return "scheduled";
    case "subscription.activated":
    case "subscription.charged":
    case "subscription.resumed": {
      const pay = evt.payload.payment?.entity;
      await prisma.gym.update({
        where: { id: gym.id },
        data: {
          subStatus: "ACTIVE",
          razorpaySubId: sub.id,
          saasPlan: plan,
          billingCycle: cycle,
          ...(periodEnd ? { currentPeriodEnd: periodEnd } : {}),
        },
      });
      if (evt.event === "subscription.charged" && pay) {
        const res = await prisma.saasPayment.createMany({
          data: [
            {
              gymId: gym.id,
              razorpayPaymentId: pay.id,
              razorpaySubId: sub.id,
              amountPaise: pay.amount,
              plan,
              periodEnd,
            },
          ],
          skipDuplicates: true,
        });
        if (res.count) {
          await tellOwners(
            gym.id,
            "Torq subscription paid",
            `₹${(pay.amount / 100).toLocaleString("en-IN")} received for Torq ${planInfo(plan).name}. Thank you!`,
          );
          await rewardReferrer(gym.id);
        }
      }
      return "active";
    }
    case "subscription.pending":
    case "subscription.halted":
      await prisma.gym.update({
        where: { id: gym.id },
        data: { subStatus: "PAST_DUE" },
      });
      await tellOwners(
        gym.id,
        "Torq payment failed",
        "We couldn't charge your Torq subscription. Update your UPI or card from the Billing page to avoid interruption.",
        `past-due-${sub.id}-${periodEnd?.toISOString().slice(0, 10) ?? ""}`,
      );
      return "past due";
    case "subscription.cancelled":
      await prisma.gym.update({
        where: { id: gym.id },
        data: { subStatus: "CANCELLED" },
      });
      return "cancelled";
    case "subscription.completed":
    case "subscription.expired":
      await prisma.gym.update({
        where: { id: gym.id },
        data: { subStatus: "ENDED" },
      });
      return "ended";
    default:
      return "ignored";
  }
}

/** Billing state for a gym, for gating features. */
export async function getGymAccess(gymId: string) {
  const gym = await prisma.gym.findUniqueOrThrow({
    where: { id: gymId },
    select: {
      saasPlan: true,
      subStatus: true,
      trialEndsAt: true,
      currentPeriodEnd: true,
      isDemo: true,
    },
  });
  return gymAccess(gym);
}

/** Active (not deactivated) members, for the plan's member limit. */
export const activeMemberCount = (gymId: string) =>
  prisma.profile.count({ where: { gymId, role: "MEMBER", isActive: true } });

/** Error text when the gym's plan can't take another active member, else null. */
export async function memberLimitError(gymId: string) {
  const access = await getGymAccess(gymId);
  if (access.locked)
    return "Your Torq trial or subscription has ended. Choose a plan on the Billing page to add members.";
  if (access.memberLimit === null) return null;
  const n = await activeMemberCount(gymId);
  return n >= access.memberLimit
    ? `Your ${access.plan.name} plan allows ${access.memberLimit} active members. Upgrade on the Billing page to add more.`
    : null;
}
