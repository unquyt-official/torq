import { cn } from "@/lib/utils";

/**
 * The athlete mark, in the active colour theme. CSS picks the matching copy
 * (public/brand/mark-<theme>.png, built by scripts/make-brand-assets.mjs).
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("unquyt-mark inline-block h-12 shrink-0", className)}
    />
  );
}

/**
 * The UnQuyt logo: the athlete mark beside the heavy italic wordmark.
 * "Un" follows the text colour; the mark's glow and "Quyt" follow the theme.
 */
export function Logo({
  className,
  mark: showMark = true,
}: {
  className?: string;
  /** Leave the athlete mark out (wordmark only). */
  mark?: boolean;
}) {
  return (
    <span
      className={cn(
        "font-heading inline-flex items-center gap-[0.2em] text-2xl leading-none font-extrabold tracking-wide italic",
        className,
      )}
    >
      {showMark && <LogoMark className="-my-[0.2em] h-[1.5em]" />}
      <span>
        Un<span className="unquyt-quyt">Quyt</span>
      </span>
    </span>
  );
}
