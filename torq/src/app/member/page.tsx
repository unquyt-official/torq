import type { Metadata } from "next";
import { CalendarClock, Dumbbell, Target } from "lucide-react";

import { StatCard } from "@/components/stat-card";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Today · Torq" };

const GOAL_LABELS = {
  FAT_LOSS: "Fat loss",
  MUSCLE_GAIN: "Muscle gain",
  STRENGTH: "Strength",
  ENDURANCE: "Endurance",
  GENERAL_FITNESS: "General fitness",
} as const;

export default async function MemberHome() {
  const member = await requireProfile(["MEMBER"]);

  const [membership, trainer] = await Promise.all([
    prisma.membership.findFirst({
      where: { memberId: member.id, status: "ACTIVE" },
      orderBy: { endDate: "desc" },
      include: { plan: true },
    }),
    member.trainerId
      ? prisma.profile.findUnique({
          where: { id: member.trainerId },
          select: { fullName: true },
        })
      : null,
  ]);

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="text-2xl font-bold">
          Hi {member.fullName.split(" ")[0]} 💪
        </h1>
        <p className="text-muted-foreground">Welcome to {member.gym?.name}.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          icon={CalendarClock}
          label={membership ? `${membership.plan.name} plan` : "Membership"}
          value={
            membership
              ? `Till ${membership.endDate.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`
              : "Not active"
          }
        />
        <StatCard
          icon={Dumbbell}
          label="Your trainer"
          value={trainer?.fullName ?? "—"}
        />
        <StatCard
          icon={Target}
          label="Goal"
          value={member.goal ? GOAL_LABELS[member.goal] : "Not set"}
        />
      </div>
      <p className="text-muted-foreground text-sm">
        Your workout and meal plans will appear here soon.
      </p>
    </div>
  );
}
