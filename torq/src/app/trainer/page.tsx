import type { Metadata } from "next";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MembershipBadge } from "@/components/membership-badge";
import { requireProfile } from "@/lib/auth";
import { GOAL_LABELS } from "@/lib/labels";
import { membershipState, todayIST } from "@/lib/membership";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "My clients · Torq" };

export default async function TrainerHome() {
  const trainer = await requireProfile(["TRAINER"]);
  const today = todayIST();
  const clients = await prisma.profile.findMany({
    where: { gymId: trainer.gymId!, trainerId: trainer.id, role: "MEMBER" },
    orderBy: { fullName: "asc" },
    select: {
      id: true,
      fullName: true,
      phone: true,
      goal: true,
      healthNotes: true,
      memberships: {
        where: { status: "ACTIVE" },
        orderBy: { endDate: "desc" },
        take: 1,
        select: { endDate: true },
      },
    },
  });

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="text-3xl">Hi {trainer.fullName.split(" ")[0]} 👋</h1>
        <p className="text-muted-foreground">
          Trainer at {trainer.gym?.name} · {clients.length} client
          {clients.length === 1 ? "" : "s"}
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>My clients</CardTitle>
        </CardHeader>
        <CardContent>
          {clients.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No clients assigned yet. Your gym owner assigns members to you.
            </p>
          ) : (
            <ul className="divide-y">
              {clients.map((c) => (
                <li key={c.id} className="grid gap-1 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{c.fullName}</span>
                    <MembershipBadge
                      state={membershipState(c.memberships[0]?.endDate, today)}
                    />
                  </div>
                  <p className="text-muted-foreground text-sm">
                    {[c.goal && GOAL_LABELS[c.goal], c.phone]
                      .filter(Boolean)
                      .join(" · ") || "No details yet"}
                  </p>
                  {c.healthNotes && (
                    <p className="text-sm text-amber-800 dark:text-amber-300">
                      ⚠ {c.healthNotes}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <p className="text-muted-foreground text-sm">
        Workout and meal plan builders are coming next.
      </p>
    </div>
  );
}
