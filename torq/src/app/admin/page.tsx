import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Clock, CreditCard, IndianRupee, Store } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Logo } from "@/components/logo";
import { StatCard } from "@/components/stat-card";
import { formatInr } from "@/lib/labels";
import { addDays, todayIST } from "@/lib/membership";
import { formatDateIST } from "@/lib/payments";
import { requirePlatformAdmin } from "@/lib/platform-admin";
import { prisma } from "@/lib/prisma";
import { isRazorpayConfigured } from "@/lib/razorpay";
import { gymAccess, planInfo } from "@/lib/saas";
import { RefundedButton, ResetDemoButton } from "./admin-buttons";

export const metadata: Metadata = { title: "Torq admin" };

export default function AdminPage() {
  return (
    <main className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8">
      <div className="flex items-center justify-between">
        <Link href="/dashboard" aria-label="Torq home">
          <Logo />
        </Link>
        <span className="text-muted-foreground text-sm">Torq admin</span>
      </div>
      <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
        <AdminContent />
      </Suspense>
    </main>
  );
}

async function AdminContent() {
  await requirePlatformAdmin();
  const [gyms, memberCounts, payments30] = await Promise.all([
    prisma.gym.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        referredBy: { select: { name: true } },
        profiles: {
          where: { role: "OWNER" },
          select: { fullName: true, email: true, phone: true },
          take: 1,
        },
      },
    }),
    prisma.profile.groupBy({
      by: ["gymId"],
      where: { role: "MEMBER", isActive: true },
      _count: true,
    }),
    prisma.saasPayment.aggregate({
      where: { paidAt: { gte: addDays(todayIST(), -30) } },
      _sum: { amountPaise: true },
    }),
  ]);
  const members = new Map(memberCounts.map((m) => [m.gymId, m._count]));
  const real = gyms.filter((g) => !g.isDemo);
  const rows = real.map((g) => ({ g, access: gymAccess(g) }));
  const paying = rows.filter(({ g }) =>
    ["ACTIVE", "PAST_DUE"].includes(g.subStatus),
  );
  const mrr = paying.reduce(
    (s, { g }) => s + planInfo(g.saasPlan).monthlyInr,
    0,
  );
  const trials = rows.filter(
    ({ access, g }) => access.onTrial && !["ACTIVE"].includes(g.subStatus),
  );
  const refunds = real.filter((g) => g.referralRewardDue);

  return (
    <>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard icon={Store} label="Gyms" value={real.length} />
        <StatCard icon={CreditCard} label="Paying" value={paying.length} />
        <StatCard icon={Clock} label="On trial" value={trials.length} />
        <StatCard
          icon={IndianRupee}
          featured
          label="Monthly revenue (MRR)"
          value={formatInr(mrr)}
        />
      </div>
      <p className="text-muted-foreground text-sm">
        Collected in the last 30 days:{" "}
        {formatInr((payments30._sum.amountPaise ?? 0) / 100)}.
        {!isRazorpayConfigured() &&
          " Razorpay isn't connected yet, so no gym can pay online."}
      </p>

      {refunds.length > 0 && (
        <Card className="border-amber-500">
          <CardHeader>
            <CardTitle>Referral refunds to make</CardTitle>
            <CardDescription>
              These gyms brought in a paying gym while already paying. Refund
              one month of the referrer&apos;s latest payment in Razorpay, then
              mark it done.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm">
            {refunds.map((g) => (
              <div
                key={g.id}
                className="flex items-center justify-between gap-2"
              >
                <span>
                  Refund <strong>{g.referredBy?.name ?? "referrer"}</strong> for
                  bringing in {g.name}
                </span>
                <RefundedButton gymId={g.id} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>All gyms</CardTitle>
          <ResetDemoButton />
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-muted-foreground text-left">
              <tr>
                <th className="py-2 pr-3">Gym</th>
                <th className="pr-3">Owner</th>
                <th className="pr-3">Plan</th>
                <th className="pr-3">Status</th>
                <th className="pr-3">Members</th>
                <th className="pr-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map(({ g, access }) => {
                const o = g.profiles[0];
                return (
                  <tr key={g.id}>
                    <td className="py-2 pr-3">
                      <div className="font-medium">{g.name}</div>
                      <div className="text-muted-foreground text-xs">
                        {g.city}
                        {g.referredBy && ` · invited by ${g.referredBy.name}`}
                      </div>
                    </td>
                    <td className="pr-3">
                      <div>{o?.fullName}</div>
                      <div className="text-muted-foreground text-xs">
                        {o?.email ?? o?.phone}
                      </div>
                    </td>
                    <td className="pr-3">
                      {planInfo(g.saasPlan).name}
                      <span className="text-muted-foreground text-xs">
                        {" "}
                        {g.billingCycle === "YEARLY" ? "yearly" : "monthly"}
                      </span>
                    </td>
                    <td className="pr-3">
                      {access.locked ? (
                        <Badge variant="destructive">Locked</Badge>
                      ) : access.onTrial && g.subStatus !== "SCHEDULED" ? (
                        <Badge variant="outline">
                          Trial · {access.trialDaysLeft}d left
                        </Badge>
                      ) : (
                        <Badge
                          variant={
                            g.subStatus === "ACTIVE" ? "default" : "secondary"
                          }
                        >
                          {g.subStatus.toLowerCase().replace("_", " ")}
                        </Badge>
                      )}
                      {g.currentPeriodEnd && (
                        <div className="text-muted-foreground text-xs">
                          paid to {formatDateIST(g.currentPeriodEnd)}
                        </div>
                      )}
                    </td>
                    <td className="pr-3">{members.get(g.id) ?? 0}</td>
                    <td className="pr-3">{formatDateIST(g.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </>
  );
}
