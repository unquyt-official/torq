"use client";

import { useActionState } from "react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useFormAction } from "@/hooks/use-form-action";
import { FormField } from "@/components/form-field";
import { FormStatus } from "@/components/form-status";
import { MembershipBadge } from "@/components/membership-badge";
import { SelectField } from "@/components/select-field";
import { SubmitButton } from "@/components/submit-button";
import type { FormState } from "@/lib/forms";
import type { MembershipState } from "@/lib/membership";
import { addMembership, cancelMembership } from "./actions";

export type MembershipRow = {
  id: string;
  planName: string;
  start: string; // formatted
  end: string; // formatted
  status: "ACTIVE" | "EXPIRED" | "FROZEN" | "CANCELLED";
  price: string;
};

export function MembershipPanel({
  memberId,
  state,
  summary,
  history,
  plans,
  nextStart,
}: {
  memberId: string;
  state: MembershipState;
  summary: string;
  history: MembershipRow[];
  plans: { value: string; label: string }[];
  /** "YYYY-MM-DD": today, or the day after the current membership ends. */
  nextStart: string;
}) {
  const [addState, onAdd, adding] = useFormAction<FormState>(addMembership, {});
  const [cancelState, cancel] = useActionState<FormState, FormData>(
    cancelMembership,
    {},
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Membership <MembershipBadge state={state} />
        </CardTitle>
        <CardDescription>{summary}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        <form onSubmit={onAdd} className="grid gap-3">
          <input type="hidden" name="memberId" value={memberId} />
          <p className="text-sm font-medium">
            {state === "none" ? "Start a membership" : "Renew / add membership"}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField
              label="Plan"
              name="planId"
              placeholder={
                plans.length ? "Choose a plan" : "Create a plan first"
              }
              options={plans}
              required
              errors={addState.fieldErrors?.planId}
            />
            <FormField
              key={nextStart}
              label="Start date"
              name="startDate"
              type="date"
              defaultValue={nextStart}
              required
              errors={addState.fieldErrors?.startDate}
            />
          </div>
          <FormStatus state={addState} />
          <SubmitButton
            disabled={!plans.length}
            className="w-fit"
            pendingLabel="Adding…"
            pending={adding}
          >
            Add membership
          </SubmitButton>
        </form>

        {history.length > 0 && (
          <div className="grid gap-2">
            <p className="text-sm font-medium">History</p>
            <ul className="divide-y rounded-lg border">
              {history.map((m) => (
                <li
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"
                >
                  <div>
                    <p className="font-medium">
                      {m.planName}{" "}
                      <span className="text-muted-foreground font-normal">
                        · {m.price}
                      </span>
                    </p>
                    <p className="text-muted-foreground">
                      {m.start} → {m.end}
                    </p>
                  </div>
                  {m.status === "ACTIVE" ? (
                    <form action={cancel}>
                      <input type="hidden" name="membershipId" value={m.id} />
                      <SubmitButton
                        variant="ghost"
                        size="sm"
                        pendingLabel="Cancelling…"
                      >
                        Cancel
                      </SubmitButton>
                    </form>
                  ) : (
                    <Badge variant="outline">{m.status.toLowerCase()}</Badge>
                  )}
                </li>
              ))}
            </ul>
            <FormStatus state={cancelState} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
