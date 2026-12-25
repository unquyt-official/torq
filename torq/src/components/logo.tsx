import type { CSSProperties } from "react";
import glow from "@/assets/brand/mark-glow.png";
import shape from "@/assets/brand/mark-shape.png";
import { cn } from "@/lib/utils";

const mask = (src: string): CSSProperties => ({
  WebkitMaskImage: `url(${src})`,
  maskImage: `url(${src})`,
  WebkitMaskSize: "contain",
  maskSize: "contain",
  WebkitMaskRepeat: "no-repeat",
  maskRepeat: "no-repeat",
  WebkitMaskPosition: "center",
  maskPosition: "center",
});

/**
 * The athlete mark, drawn from two masks so it follows the page:
 * the silhouette takes the text colour (white in the dark header),
 * the crescent and rim light take the gym's colour theme.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("relative inline-block h-12 shrink-0", className)}
      style={{ aspectRatio: `${shape.width} / ${shape.height}` }}
    >
      <span className="absolute inset-0 bg-current" style={mask(shape.src)} />
      <span className="unquyt-glow absolute inset-0" style={mask(glow.src)} />
    </span>
  );
}

/**
 * The UnQuyt logo: the athlete mark beside the heavy italic wordmark.
 * "Un" and the silhouette follow the text colour; "Quyt" and the crescent
 * follow the colour theme.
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
