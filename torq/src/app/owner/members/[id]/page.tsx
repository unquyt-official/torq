import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDelete } from "@/components/confirm-delete";
import { PageHeader } from "@/components/page-header";
import { formatDate, formatInr, toDateInput } from "@/lib/labels";
import { addDays, daysLeft, membershipState, todayIST } from "@/lib/membership";
import { requireOwner } from "@/lib/owner";
import { prisma } from "@/lib/prisma";
import { isAdminConfigured } from "@/lib/supabase/admin";
import { AccessPanel } from "../../access-panel";
import { deleteMember } from "../actions";
import { MemberForm } from "../member-form";
import { MembershipPanel } from "../membership-panel";

export const metadata: Metadata = { title: "Member · Torq" };

export default async function MemberPage({
  params,
}: PageProps<"/owner/members/[id]">) {
  const { owner, gymId } = await requireOwner();
  const { id } = await params;

  const member = await prisma.profile
    .findFirst({
      where: { id, gymId, role: "MEMBER" },
      include: {
        memberships: {
          orderBy: [{ endDate: "desc" }, { createdAt: "desc" }],
          include: { plan: true },
        },
      },
    })
    .catch(() => null); // invalid uuid -> not found
  if (!member) notFound();

  const [trainers, plans] = await Promise.all([
    prisma.profile.findMany({
      where: { gymId, role: "TRAINER" },
      orderBy: { fullName: "asc" },
      select: { id: true, fullName: true },
    }),
    prisma.membershipPlan.findMany({
      where: { gymId, isActive: true },
      orderBy: { durationMonths: "asc" },
    }),
  ]);

  const today = todayIST();
  const current = member.memberships.find((m) => m.status === "ACTIVE");
  const state = membershipState(current?.endDate, today);
  const left = current ? daysLeft(current.endDate, today) : 0;
  const summary = !current
    ? "No membership yet."
    : state === "expired"
      ? `${current.plan.name} ended on ${formatDate(current.endDate)}.`
      : `${current.plan.name} · valid till ${formatDate(current.endDate)} (${left} day${left === 1 ? "" : "s"} left).`;
  // Renewals start the day after the current membership ends (if it hasn't ended yet).
  const nextStart =
    current && current.endDate >= today ? addDays(current.endDate, 1) : today;

  return (
    <div className="grid gap-8">
      <PageHeader
        title={member.fullName}
        description={`Member since ${formatDate(member.createdAt)}`}
        backHref="/owner/members"
        backLabel="All members"
        actions={
          <ConfirmDelete
            id={member.id}
            action={deleteMember}
            title={`Delete ${member.fullName}?`}
            description="This permanently removes the member, their membership history and their login. This can't be undone."
          />
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_400px]">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardContent>
            <MemberForm
              member={member}
              trainers={trainers.map((t) => ({
                value: t.id,
                label: t.fullName,
              }))}
            />
          </CardContent>
        </Card>
        <div className="grid gap-6">
          <MembershipPanel
            memberId={member.id}
            state={state}
            summary={summary}
            nextStart={toDateInput(nextStart)}
            plans={plans.map((p) => ({
              value: p.id,
              label: `${p.name} · ${formatInr(p.priceInr)}`,
            }))}
            history={member.memberships.map((m) => ({
              id: m.id,
              planName: m.plan.name,
              price: formatInr(m.plan.priceInr),
              start: formatDate(m.startDate),
              end: formatDate(m.endDate),
              status: m.status,
            }))}
          />
          <AccessPanel
            profileId={member.id}
            hasLogin={Boolean(member.userId)}
            email={member.email}
            phone={member.phone}
            name={member.fullName}
            gymName={owner.gym?.name ?? "your gym"}
            configured={isAdminConfigured()}
          />
        </div>
      </div>
    </div>
  );
}
