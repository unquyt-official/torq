"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { adminResetDemo, markReferralRefunded } from "./actions";

function useRun() {
  const [pending, start] = useTransition();
  const run = (
    fn: () => Promise<{ ok: boolean; message?: string; error?: string }>,
  ) =>
    start(async () => {
      const r = await fn();
      if (r.ok) toast.success(r.message);
      else toast.error(r.error);
    });
  return [pending, run] as const;
}

export function ResetDemoButton() {
  const [pending, run] = useRun();
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() => run(adminResetDemo)}
    >
      {pending ? "Rebuilding…" : "Reset demo gym"}
    </Button>
  );
}

export function RefundedButton({ gymId }: { gymId: string }) {
  const [pending, run] = useRun();
  return (
    <Button
      size="sm"
      disabled={pending}
      onClick={() => run(() => markReferralRefunded(gymId))}
    >
      Mark refunded
    </Button>
  );
}
