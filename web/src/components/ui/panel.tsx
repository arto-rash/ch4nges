import { cn } from "@/lib/cn";

export function Panel({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("surface", className)} {...props} />;
}

export function PanelHeader({ title, aside, className, eyebrow }: { title: React.ReactNode; aside?: React.ReactNode; className?: string; eyebrow?: React.ReactNode }) {
  return (
    <div className={cn("flex min-h-12 items-center justify-between gap-3 border-b border-line px-4 py-2.5", className)}>
      <div className="min-w-0">
        {eyebrow && <div className="eyebrow mb-0.5">{eyebrow}</div>}
        <h2 className="truncate text-[13px] font-semibold">{title}</h2>
      </div>
      {aside && <div className="flex shrink-0 items-center gap-2">{aside}</div>}
    </div>
  );
}

export function Stat({ label, value, unit, hint, className, tone }: { label: React.ReactNode; value: React.ReactNode; unit?: React.ReactNode; hint?: React.ReactNode; className?: string; tone?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <div className="eyebrow">{label}</div>
      <div className="mt-1.5 flex items-baseline gap-1">
        <span className="tnum text-[26px] leading-none font-medium tracking-tight" style={tone ? { color: tone } : undefined}>
          {value}
        </span>
        {unit && <span className="text-[13px] text-dim">{unit}</span>}
      </div>
      {hint && <div className="mt-1.5 text-[12px] leading-snug text-faint">{hint}</div>}
    </div>
  );
}

export function Field({ label, value, mono }: { label: React.ReactNode; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2 text-[13px]">
      <dt className="shrink-0 text-dim">{label}</dt>
      <dd className={cn("min-w-0 text-right", mono && "tnum font-mono text-[12px]")}>{value}</dd>
    </div>
  );
}

export function Empty({ icon, title, body, action, className }: { icon?: React.ReactNode; title: React.ReactNode; body?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-10 text-center", className)}>
      {icon && <div className="mb-3 grid size-10 place-items-center rounded-full border border-line text-faint [&_svg]:size-[18px]">{icon}</div>}
      <div className="text-[14px] font-medium">{title}</div>
      {body && <p className="mt-1 max-w-sm text-[13px] text-dim">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} />;
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="inline-grid h-5 min-w-5 place-items-center rounded border border-line bg-bg-sunken px-1 font-mono text-[10.5px] text-dim">{children}</kbd>;
}
