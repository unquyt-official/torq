import Link from "next/link";
import {
  CalendarCheck,
  Dumbbell,
  IndianRupee,
  Salad,
  Sparkles,
  Users,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { ThemePicker } from "@/components/theme-picker";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const features = [
  {
    icon: Users,
    title: "Member management",
    text: "Add, edit and track every member, their plan, trainer and goals.",
  },
  {
    icon: Dumbbell,
    title: "Workout planner",
    text: "Build weekly routines; members log sets and reps from their phone.",
  },
  {
    icon: Salad,
    title: "Meal planner",
    text: "Indian food database with calories and macros — veg, non-veg, Jain.",
  },
  {
    icon: Sparkles,
    title: "AI Coach",
    text: "Generate a personalised workout and diet plan in one click.",
  },
  {
    icon: CalendarCheck,
    title: "Attendance",
    text: "QR check-in at the desk and streaks that keep members coming back.",
  },
  {
    icon: IndianRupee,
    title: "Fees & renewals",
    text: "Know who's due, send reminders and collect payments on time.",
  },
];

export default function Home() {
  return (
    <main className="relative flex flex-1 flex-col overflow-hidden">
      <div
        aria-hidden
        className="bg-primary/20 pointer-events-none absolute -top-40 left-1/2 size-[42rem] -translate-x-1/2 rounded-full blur-3xl"
      />
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5">
        <Logo className="text-3xl" />
        <nav className="flex items-center gap-2">
          <ThemePicker className="hover:bg-muted" />
          <Link href="/login" className={buttonVariants({ variant: "ghost" })}>
            Log in
          </Link>
          <Link href="/signup" className={buttonVariants()}>
            Register your gym
          </Link>
        </nav>
      </header>

      <section className="mx-auto flex w-full max-w-4xl flex-col items-center px-4 pt-16 pb-20 text-center">
        <Badge variant="secondary" className="mb-6">
          Built for independent gyms
        </Badge>
        <h1 className="text-5xl font-extrabold text-balance uppercase sm:text-7xl">
          Run your gym. <span className="text-primary">Power</span> your
          members.
        </h1>
        <p className="text-muted-foreground mt-6 max-w-2xl text-lg text-pretty">
          Torq puts members, workouts, meal plans, attendance and fees in one
          place, with an AI coach that writes personalised plans in seconds.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/signup" className={buttonVariants({ size: "lg" })}>
            Start free trial
          </Link>
          <Link
            href="/login"
            className={buttonVariants({ size: "lg", variant: "outline" })}
          >
            Member login
          </Link>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-6xl gap-4 px-4 pb-24 sm:grid-cols-2 lg:grid-cols-3">
        {features.map(({ icon: Icon, title, text }) => (
          <Card key={title}>
            <CardHeader>
              <Icon className="text-primary mb-2 size-6" />
              <CardTitle>{title}</CardTitle>
              <CardDescription>{text}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </section>

      <footer className="text-muted-foreground border-t py-6 text-center text-sm">
        © 2026 Torq
      </footer>
    </main>
  );
}
