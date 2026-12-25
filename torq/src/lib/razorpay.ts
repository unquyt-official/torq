import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { prisma } from "@/lib/prisma";
import {
  planInfo,
  planPriceInr,
  type BillingCycle,
  type SaasPlanKey,
} from "@/lib/saas";

/**
 * Razorpay Subscriptions over its REST API (https://razorpay.com/docs/api/payments/subscriptions/).
 * Test keys (rzp_test_...) work the same way, so everything can be tried before going live.
 */
const API = "https://api.razorpay.com/v1";

export const isRazorpayConfigured = () =>
  Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

export class RazorpayError extends Error {}

async function rzp<T>(path: string, body?: unknown): Promise<T> {
  const id = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!id || !secret)
    throw new RazorpayError(
      "Online billing isn't set up yet: add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to .env.",
    );
  const res = await fetch(API + path, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      Authorization:
        "Basic " + Buffer.from(`${id}:${secret}`).toString("base64"),
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as {
    error?: { description?: string };
  };
  if (!res.ok) {
    console.error("razorpay", path, res.status, json.error);
    throw new RazorpayError(
      json.error?.description ?? `Razorpay error (${res.status}).`,
    );
  }
  return json as T;
}

/** The Razorpay plan for a tier and cycle, created on first use and remembered. */
async function planIdFor(key: SaasPlanKey, cycle: BillingCycle) {
  const amount = planPriceInr(key, cycle) * 100;
  const dbKey = `${key}_${cycle}`;
  const saved = await prisma.razorpayPlan.findUnique({ where: { key: dbKey } });
  // A price change in lib/saas.ts creates a fresh plan; old subscribers keep theirs.
  if (saved && saved.amount === amount) return saved.planId;
  const plan = await rzp<{ id: string }>("/plans", {
    period: cycle === "YEARLY" ? "yearly" : "monthly",
    interval: 1,
    item: {
      name: `Torq ${planInfo(key).name} (${cycle === "YEARLY" ? "yearly" : "monthly"})`,
      amount,
      currency: "INR",
    },
  });
  await prisma.razorpayPlan.upsert({
    where: { key: dbKey },
    create: { key: dbKey, planId: plan.id, amount },
    update: { planId: plan.id, amount },
  });
  return plan.id;
}

export type RzpSubscription = {
  id: string;
  status: string;
  short_url?: string;
  current_end?: number | null;
  notes?: Record<string, string>;
};

/**
 * Starts a subscription and returns Razorpay's hosted page where the owner
 * sets up UPI AutoPay or a card. If the gym is still on trial, the first
 * charge waits until the trial ends.
 */
export async function createSubscription(opts: {
  gymId: string;
  plan: SaasPlanKey;
  cycle: BillingCycle;
  startAt?: Date | null;
}) {
  const planId = await planIdFor(opts.plan, opts.cycle);
  const startAt =
    opts.startAt && opts.startAt.getTime() > Date.now() + 10 * 60_000
      ? Math.floor(opts.startAt.getTime() / 1000)
      : undefined;
  return rzp<RzpSubscription>("/subscriptions", {
    plan_id: planId,
    total_count: opts.cycle === "YEARLY" ? 5 : 60,
    quantity: 1,
    customer_notify: 1,
    ...(startAt ? { start_at: startAt } : {}),
    notes: { gymId: opts.gymId, plan: opts.plan, cycle: opts.cycle },
  });
}

/** Stops renewals. With atCycleEnd, the gym keeps access until the paid period ends. */
export function cancelSubscription(subId: string, atCycleEnd = true) {
  return rzp<RzpSubscription>(`/subscriptions/${subId}/cancel`, {
    cancel_at_cycle_end: atCycleEnd ? 1 : 0,
  });
}

/** Checks the X-Razorpay-Signature header: HMAC-SHA256 of the raw body with the webhook secret. */
export function verifyWebhook(rawBody: string, signature: string | null) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
