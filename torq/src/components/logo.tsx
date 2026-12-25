import { cn } from "@/lib/utils";

/** The UnQuyt wordmark: heavy condensed italic, with the brand-orange full stop. */
export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "font-heading text-2xl font-extrabold tracking-wide italic",
        className,
      )}
    >
      UnQuyt<span className="text-primary">.</span>
    </span>
  );
}
