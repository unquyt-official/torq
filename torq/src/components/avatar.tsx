import { cn } from "@/lib/utils";

const TONES = [
  "bg-orange-100 text-orange-800",
  "bg-sky-100 text-sky-800",
  "bg-emerald-100 text-emerald-800",
  "bg-violet-100 text-violet-800",
  "bg-rose-100 text-rose-800",
  "bg-amber-100 text-amber-900",
  "bg-teal-100 text-teal-800",
];

/** Initials avatar with a stable colour per name. */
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
