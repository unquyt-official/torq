import type { Metadata } from "next";
import { Droplets, Dumbbell, Flame, Zap } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { HistoryStrip } from "@/components/charts/history-strip";
import { WeightChart } from "@/components/charts/weight-chart";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { requireProfile } from "@/lib/auth";
import { effectiveGoals } from "@/lib/goals";
import { todayIST } from "@/lib/membership";
import { getHistory, streak, weightSeries } from "@/lib/tracking";
import { WeightForm } from "./weight-form";

export const metadata: Metadata = { title: "Progress · Torq" };

export default async function ProgressPage() {
  const member = await requireProfile(["MEMBER"]);
  const history = await getHistory(member.id, todayIST(), 90);
  const goals = effectiveGoals(member);
  const last7 = history.slice(-7);
  const logged7 = last7.filter((d) => d.logged);
  const avg = (f: (d: (typeof history)[number]) => number) =>
    logged7.length
      ? Math.round(logged7.reduce((s, d) => s + f(d), 0) / logged7.length)
      : 0;
  const todayWeight = history[history.length - 1].weightKg;

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Your progress"
        description="Small steps every day add up. Here's your journey."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Flame}
          label="Day streak"
          value={streak(history)}
          tone="orange"
        />
        <StatCard
          icon={Dumbbell}
          label="Workouts this week"
          value={last7.filter((d) => d.workoutDone).length}
          tone="emerald"
        />
        <StatCard
          icon={Zap}
          label="Avg calories (7 days)"
          value={avg((d) => d.calories).toLocaleString("en-IN")}
          tone="violet"
          hint={`Target ${goals.calories.toLocaleString("en-IN")}`}
        />
        <StatCard
          icon={Droplets}
          label="Avg water (7 days)"
          value={`${(avg((d) => d.waterMl) / 1000).toFixed(1)} L`}
          tone="sky"
          hint={`Target ${goals.waterMl / 1000} L`}
        />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader>
            <CardTitle>Weight trend</CardTitle>
            <CardDescription>Last 90 days</CardDescription>
          </CardHeader>
          <CardContent>
            <WeightChart points={weightSeries(history)} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Weigh in</CardTitle>
            <CardDescription>
              Same time each day (ideally mornings) works best.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <WeightForm current={todayWeight ?? member.weightKg} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Last 14 days</CardTitle>
          <CardDescription>
            Daily goals: calories on target, protein, water and a workout.
            Darker means more goals hit.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <HistoryStrip days={history.slice(-14)} goals={goals} />
        </CardContent>
      </Card>
    </div>
  );
}
