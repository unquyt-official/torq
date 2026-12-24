import type { Metadata } from "next";
import Link from "next/link";
import {
  AlarmClock,
  ArrowRight,
  CalendarCheck,
  Dumbbell,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StatCard } from "@/components/stat-card";
import { formatDate } from "@/lib/labels";
import {
  addDays,
  daysLeft,
  EXPIRING_SOON_DAYS,
  todayIST,
} from "@/lib/membership";
import { requireOwner } from "@/lib/owner";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Overview · Torq" };

export default async function OwnerHome() {
  const { owner, gymId } = await requireOwner();
  const today = todayIST();
  const soon = addDays(today, EXPIRING_SOON_DAYS);
  const current = { status: "ACTIVE" as const, endDate: { gte: today } };

  const [members, activeMembers, trainers, plans, expiring] = await Promise.all(
    [
      prisma.profile.count({ where: { gymId, role: "MEMBER" } }),
      prisma.profile.count({
        where: {
          gymId,
          role: "MEMBER",
          isActive: true,
          memberships: { some: current },
        },
      }),
      prisma.profile.count({ where: { gymId, role: "TRAINER" } }),
      prisma.membershipPlan.count({ where: { gymId, isActive: true } }),
      // Members whose latest active membership ends within the week.
      prisma.membership.findMany({
        where: {
          gymId,
          status: "ACTIVE",
          endDate: { gte: today, lte: soon },
          // ...and who haven't already renewed beyond it.
          member: {
            memberships: { none: { status: "ACTIVE", endDate: { gt: soon } } },
          },
        },
        orderBy: { endDate: "asc" },
        take: 10,
        select: {
          endDate: true,
          plan: { select: { name: true } },
          member: { select: { id: true, fullName: true, phone: true } },
        },
      }),
    ],
  );

  const checklist = [
    {
      done: plans > 0,
      label: "Create your membership plans",
      href: "/owner/plans",
    },
    { done: trainers > 0, label: "Add your trainers", href: "/owner/trainers" },
    {
      done: members > 0,
      label: "Add your members",
      href: "/owner/members/new",
    },
  ];
  const setupDone = checklist.every((c) => c.done);

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="text-3xl">Hi {owner.fullName.split(" ")[0]} 👋</h1>
        <p className="text-muted-foreground">
          Here&apos;s what&apos;s happening at {owner.gym?.name}.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Users}
          label="Total members"
          value={members}
          tone="sky"
        />
        <StatCard
          icon={CalendarCheck}
          label="Active members"
          value={activeMembers}
          tone="emerald"
        />
        <StatCard
          icon={AlarmClock}
          label={`Expiring in ${EXPIRING_SOON_DAYS} days`}
          value={expiring.length}
          tone="amber"
        />
        <StatCard
          icon={Dumbbell}
          label="Trainers"
          value={trainers}
          tone="violet"
        />
      </div>

      {!setupDone && (
        <Card>
          <CardHeader>
            <CardTitle>Get your gym set up</CardTitle>
            <CardDescription>Three quick steps to get started.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-2">
              {checklist.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="hover:bg-muted flex items-center justify-between gap-4 rounded-lg p-2"
                  >
                    <span
                      className={
                        item.done
                          ? "text-muted-foreground line-through"
                          : "font-medium"
                      }
                    >
                      {item.label}
                    </span>
                    {item.done ? (
                      <Badge variant="secondary">Done</Badge>
                    ) : (
                      <ArrowRight className="text-primary size-4" />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Renewals due this week</CardTitle>
          <CardDescription>
            Give these members a call or WhatsApp before their membership ends.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {expiring.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No memberships ending in the next {EXPIRING_SOON_DAYS} days. 🎉
            </p>
          ) : (
            <ul className="divide-y">
              {expiring.map((m) => {
                const left = daysLeft(m.endDate, today);
                return (
                  <li
                    key={m.member.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                  >
                    <div>
                      <Link
                        href={`/owner/members/${m.member.id}`}
                        className="font-medium hover:underline"
                      >
                        {m.member.fullName}
                      </Link>
                      <p className="text-muted-foreground text-xs">
                        {m.plan.name} · ends {formatDate(m.endDate)}
                        {m.member.phone && ` · ${m.member.phone}`}
                      </p>
                    </div>
                    <Badge className="border-transparent bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300">
                      {left === 0
                        ? "Ends today"
                        : `${left} day${left === 1 ? "" : "s"} left`}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
