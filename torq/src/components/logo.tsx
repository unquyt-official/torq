import Image from "next/image";
import mark from "@/assets/brand/unquyt-mark.png";
import { cn } from "@/lib/utils";

/**
 * The UnQuyt logo: the athlete mark beside the heavy italic wordmark.
 * "Un" follows the text colour (readable on light pages and the dark header);
 * "Quyt" keeps the fixed brand violet, whatever colour theme a gym picks.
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
      {showMark && (
        <Image
          src={mark}
          alt=""
          loading="eager"
          className="-my-[0.2em] h-[1.5em] w-auto shrink-0"
        />
      )}
      <span>
        Un<span className="unquyt-quyt">Quyt</span>
      </span>
    </span>
  );
}

/** Just the athlete mark, e.g. for loaders. */
export function LogoMark({ className }: { className?: string }) {
  return <Image src={mark} alt="" className={cn("h-12 w-auto", className)} />;
}
