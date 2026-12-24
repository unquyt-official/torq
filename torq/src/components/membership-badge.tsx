import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { MembershipState } from "@/lib/membership";

const STYLES: Record<MembershipState, { label: string; className: string }> = {
  active: {
    label: "Active",
    className:
      "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  },
  expiring: {
    label: "Expiring soon",
    className:
      "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300",
  },
  expired: {
    label: "Expired",
    className: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  },
  none: { label: "No plan", className: "bg-muted text-muted-foreground" },
};

export function MembershipBadge({ state }: { state: MembershipState }) {
  const s = STYLES[state];
  return (
    <Badge className={cn("border-transparent", s.className)}>{s.label}</Badge>
  );
}
