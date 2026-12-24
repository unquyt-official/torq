import { cn } from "@/lib/utils";

// Monochrome: different strengths of the theme colour, stable per name.
const TONES = [
  "bg-primary/15 text-primary",
  "bg-primary/25 text-foreground",
  "bg-primary text-primary-foreground",
  "bg-secondary text-secondary-foreground",
  "bg-primary/40 text-foreground",
  "bg-accent text-accent-foreground",
];

/** Initials avatar with a stable shade per name. */
export function Avatar({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  const hash = [...name].reduce(
    (h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0,
    7,
  );
  return (
    <span
      aria-hidden
      className={cn(
        "font-heading inline-flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold",
        TONES[hash % TONES.length],
        className,
      )}
    >
      {initials || "?"}
    </span>
  );
}
