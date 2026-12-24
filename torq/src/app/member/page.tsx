import type { Metadata } from "next";
import Link from "next/link";
import { Flame, MessageSquareQuote, Salad } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar } from "@/components/avatar";
import { ProgressRing } from "@/components/charts/progress-ring";
import { ContactButtons } from "@/components/contact-buttons";
import { MembershipBadge } from "@/components/membership-badge";
import { requireProfile } from "@/lib/auth";
import { effectiveGoals } from "@/lib/goals";
import { formatDate } from "@/lib/labels";
import { daysLeft, membershipState, todayIST } from "@/lib/membership";
import { prisma } from "@/lib/prisma";
import { getHistory, streak } from "@/lib/tracking";
import { QuickLog } from "./quick-log";

export const metadata: Metadata = { title: "Today · Torq" };

function greeting(): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      hourCycle: "h23",
    }).format(new Date()),
  );
  return hour < 12
    ? "Good morning"
    : hour < 17
      ? "Good afternoon"
      : "Good evening";
}

export default async function MemberToday() {
  const member = await requireProfile(["MEMBER"]);
  const today = todayIST();

  const [history, trainer, membership] = await Promise.all([
    getHistory(member.id, today, 60),
    member.trainerId
      ? prisma.profile.findUnique({
          where: { id: member.trainerId },
          select: { fullName: true, phone: true },
        })
      : null,
    prisma.membership.findFirst({
      where: { memberId: member.id, status: "ACTIVE" },
      orderBy: { endDate: "desc" },
      include: { plan: { select: { name: true } } },
    }),
  ]);

  const goals = effectiveGoals(member);
  const t = history[history.length - 1];
  const days = streak(history);
  const goalsDone = [
    t.calories >= goals.calories * 0.85,
    t.proteinG >= goals.proteinG * 0.9,
    t.waterMl >= goals.waterMl,
    t.steps >= goals.steps,
  ].filter(Boolean).length;
  const cheer =
    goalsDone === 4
      ? "All goals smashed today. Legend! 🏆"
      : t.logged
        ? `${goalsDone} of 4 goals done. Keep going!`
        : "Let's make today count. Start by logging a glass of water.";
  const msState = membershipState(membership?.endDate, today);
  const firstName = member.fullName.split(" ")[0];

  return (
    <div className="grid gap-6">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-zinc-950 via-zinc-900 to-orange-950 p-6 text-white shadow-lg">
        <div
          aria-hidden
          className="bg-primary/30 absolute -top-16 -right-16 size-56 rounded-full blur-3xl"
        />
        <p className="relative text-sm text-white/60">
          {today.toLocaleDateString("en-IN", {
            timeZone: "UTC",
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </p>
        <h1 className="relative mt-1 text-3xl sm:text-4xl">
          {greeting()}, {firstName}!
        </h1>
        <p className="relative mt-2 text-white/80">{cheer}</p>
        <div className="relative mt-4 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-sm font-medium">
            <Flame className="size-4 text-orange-400" />
            {days > 0 ? `${days}-day streak` : "Start your streak today"}
          </span>
          {membership && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-sm">
              {membership.plan.name} ·{" "}
              {msState === "expired"
                ? "expired"
                : `${daysLeft(membership.endDate, today)} days left`}
            </span>
          )}
        </div>
      </section>

      {/* Rings */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Today&apos;s goals</CardTitle>
          <Link href="/member/food" className={buttonVariants({ size: "sm" })}>
            <Salad /> Log food
          </Link>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          <ProgressRing
            label="Calories"
            value={t.calories}
            goal={goals.calories}
            unit="kcal"
            className="text-orange-500"
          />
          <ProgressRing
            label="Protein"
            value={t.proteinG}
            goal={goals.proteinG}
            unit="g"
            className="text-violet-500"
          />
          <ProgressRing
            label="Water"
            value={t.waterMl}
            goal={goals.waterMl}
            unit="ml"
            className="text-sky-500"
          />
          <ProgressRing
            label="Steps"
            value={t.steps}
            goal={goals.steps}
            className="text-emerald-500"
          />
        </CardContent>
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
        <QuickLog
          waterMl={t.waterMl}
          waterGoalMl={goals.waterMl}
          steps={t.steps}
          workoutDone={t.workoutDone}
          energy={t.energy}
        />

        <div className="grid gap-6">
          {member.coachNote && (
            <Card className="border-primary/30 bg-primary/5">
              <CardContent className="grid gap-2">
                <p className="text-primary flex items-center gap-2 text-sm font-semibold">
                  <MessageSquareQuote className="size-4" /> Note from{" "}
                  {trainer?.fullName.split(" ")[0] ?? "your coach"}
                </p>
                <p className="whitespace-pre-line">{member.coachNote}</p>
                {member.coachNoteAt && (
                  <p className="text-muted-foreground text-xs">
                    {formatDate(member.coachNoteAt)}
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Your trainer</CardTitle>
            </CardHeader>
            <CardContent>
              {trainer ? (
                <div className="grid gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={trainer.fullName} />
                    <div>
                      <p className="font-medium">{trainer.fullName}</p>
                      <p className="text-muted-foreground text-sm">
                        Here to help: message anytime
                      </p>
                    </div>
                  </div>
                  <ContactButtons
                    phone={trainer.phone}
                    message={`Hi ${trainer.fullName.split(" ")[0]}, it's ${firstName} from ${member.gym?.name ?? "the gym"}.`}
                  />
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">
                  No trainer assigned yet. Ask at the front desk.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between gap-3">
              <div>
                <p className="text-muted-foreground text-sm">Membership</p>
                <p className="font-medium">
                  {membership
                    ? `${membership.plan.name} · till ${formatDate(membership.endDate)}`
                    : "No active plan"}
                </p>
              </div>
              <MembershipBadge state={msState} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
