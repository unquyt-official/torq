import { NextResponse, type NextRequest } from "next/server";

import { runGymSweep } from "@/lib/membership-sweep";
import { prisma } from "@/lib/prisma";

/**
 * Daily job (point a scheduler, e.g. Vercel Cron, at this URL once a day).
 * Protected by CRON_SECRET: send "Authorization: Bearer <CRON_SECRET>".
 * Owners opening the app also trigger their gym's check, so this is a safety net.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const gyms = await prisma.gym.findMany({ select: { id: true } });
  const results = [];
  for (const g of gyms)
    results.push({ gymId: g.id, ...(await runGymSweep(g.id)) });
  return NextResponse.json({ ok: true, results });
}
