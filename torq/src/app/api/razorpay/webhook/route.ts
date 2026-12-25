import { applyRazorpayEvent } from "@/lib/billing";
import { verifyWebhook } from "@/lib/razorpay";

/**
 * Razorpay calls this when a subscription is set up, charged, fails or ends.
 * Set it up in Razorpay → Settings → Webhooks with RAZORPAY_WEBHOOK_SECRET.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhook(raw, req.headers.get("x-razorpay-signature")))
    return new Response("Invalid signature", { status: 401 });
  let evt;
  try {
    evt = JSON.parse(raw);
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }
  try {
    const result = await applyRazorpayEvent(evt);
    return Response.json({ ok: true, result });
  } catch (e) {
    console.error("razorpay webhook", e);
    // 500 makes Razorpay retry later.
    return new Response("Error", { status: 500 });
  }
}
