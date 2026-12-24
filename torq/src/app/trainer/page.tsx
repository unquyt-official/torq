import type { Metadata } from "next";
import { Users } from "lucide-react";

import { StatCard } from "@/components/stat-card";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "My clients · Torq" };

export default async function TrainerHome() {
  const trainer = await requireProfile(["TRAINER"]);
  const clients = await prisma.profile.count({
    where: { gymId: trainer.gymId!, trainerId: trainer.id, role: "MEMBER" },
  });

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="text-2xl font-bold">
          Hi {trainer.fullName.split(" ")[0]} 👋
        </h1>
        <p className="text-muted-foreground">Trainer at {trainer.gym?.name}.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Assigned clients" value={clients} />
      </div>
      <p className="text-muted-foreground text-sm">
        Your client list and the workout and meal plan builders are coming soon.
      </p>
    </div>
  );
}
