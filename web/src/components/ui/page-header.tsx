import { cn } from "@/lib/cn";

/** Screen title in the Cinematic manner: a spaced kicker over a light headline. */
export function PageHeader({ kicker, title, aside, className }: { kicker?: React.ReactNode; title: React.ReactNode; aside?: React.ReactNode; className?: string }) {
  return (
    <header className={cn("flex flex-wrap items-end justify-between gap-x-8 gap-y-5", className)}>
      <div className="min-w-0">
        {kicker && <div className="eyebrow mb-4">{kicker}</div>}
        <h1 className="font-display text-[clamp(38px,4.2vw,58px)]">{title}</h1>
      </div>
      {aside && <div className="flex shrink-0 flex-wrap items-center gap-3">{aside}</div>}
    </header>
  );
}
