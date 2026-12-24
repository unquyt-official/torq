import type { Metadata } from "next";
import { CalendarClock, ClipboardList, Dumbbell, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StatCard } from "@/components/stat-card";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Overview · Torq" };

export default async function OwnerHome() {
  const owner = await requireProfile(["OWNER", "PLATFORM_ADMIN"]);
  const gymId = owner.gymId!;

  const [members, trainers, activeMemberships, plans] = await Promise.all([
    prisma.profile.count({ where: { gymId, role: "MEMBER" } }),
    prisma.profile.count({ where: { gymId, role: "TRAINER" } }),
    prisma.membership.count({ where: { gymId, status: "ACTIVE" } }),
    prisma.membershipPlan.count({ where: { gymId, isActive: true } }),
  ]);

  const firstName = owner.fullName.split(" ")[0];
  const checklist = [
    {
      done: plans > 0,
      label: "Create your membership plans (monthly, quarterly…)",
    },
    { done: trainers > 0, label: "Add your trainers" },
    { done: members > 0, label: "Add your members and invite them to log in" },
  ];

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="text-2xl font-bold">Hi {firstName} 👋</h1>
        <p className="text-muted-foreground">
          Here&apos;s what&apos;s happening at {owner.gym?.name}.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Members" value={members} />
        <StatCard
          icon={CalendarClock}
          label="Active memberships"
          value={activeMemberships}
        />
        <StatCard icon={Dumbbell} label="Trainers" value={trainers} />
        <StatCard icon={ClipboardList} label="Membership plans" value={plans} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Get your gym set up</CardTitle>
          <CardDescription>
            Member management arrives in the next update. Here&apos;s what
            you&apos;ll do first.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-3">
            {checklist.map((item) => (
              <li
                key={item.label}
                className="flex items-center justify-between gap-4"
              >
                <span
                  className={
                    item.done ? "text-muted-foreground line-through" : ""
                  }
                >
                  {item.label}
                </span>
                <Badge variant={item.done ? "secondary" : "outline"}>
                  {item.done ? "Done" : "To do"}
                </Badge>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
