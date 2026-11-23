import { cn } from "@/lib/cn";

/**
 * The wordmark and the C-and-molecule mark, traced to vector from the team's
 * final logo. Drawn as a CSS mask filled with currentColor, so they are sharp
 * at any size and take the text colour of whatever theme they sit in.
 */
function Masked({ src, ratio, className, label }: { src: string; ratio: string; className?: string; label?: string }) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("block bg-current", className)}
      style={{ aspectRatio: ratio, mask: `url(${src}) center / contain no-repeat`, WebkitMask: `url(${src}) center / contain no-repeat` }}
    />
  );
}

export function Wordmark({ className }: { className?: string }) {
  return <Masked src="/brand/logo.svg" ratio="935 / 241" className={className} label="CH4NGES" />;
}

export function Mark({ className }: { className?: string }) {
  return <Masked src="/brand/mark.svg" ratio="1" className={className} />;
}
