"use client";

import * as RSlider from "@radix-ui/react-slider";
import * as RSwitch from "@radix-ui/react-switch";
import { cn } from "@/lib/cn";

export function Slider({ value, onChange, min = 0, max = 100, step = 1, label, className }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; label: string; className?: string }) {
  return (
    <RSlider.Root className={cn("relative flex h-5 w-full touch-none items-center select-none", className)} value={[value]} min={min} max={max} step={step} onValueChange={(v) => onChange(v[0])}>
      <RSlider.Track className="relative h-1 grow rounded-full bg-line">
        <RSlider.Range className="absolute h-full rounded-full bg-text" />
      </RSlider.Track>
      <RSlider.Thumb aria-label={label} className="block size-4 rounded-full border border-line-strong bg-panel shadow-sm transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-amber" />
    </RSlider.Root>
  );
}

export function Switch({ checked, onChange, label, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; id?: string }) {
  return (
    <RSwitch.Root
      id={id}
      aria-label={label}
      checked={checked}
      onCheckedChange={onChange}
      className="relative h-5 w-9 shrink-0 rounded-full border border-line-strong bg-bg-sunken transition-colors data-[state=checked]:border-transparent data-[state=checked]:bg-text"
    >
      <RSwitch.Thumb className="block size-4 translate-x-0.5 rounded-full bg-dim shadow transition-transform data-[state=checked]:translate-x-[17px] data-[state=checked]:bg-bg" />
    </RSwitch.Root>
  );
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-9 w-full rounded-lg border border-line bg-bg-sunken px-3 text-[13px] text-text placeholder:text-faint transition-colors hover:border-line-strong focus:border-text/40 focus:bg-panel",
        className,
      )}
      {...props}
    />
  );
}

/** Number input with a fixed unit on the right; large on touch screens for the field app. */
export function NumberField({ label, unit, value, onChange, step = "any", min, id, hint }: { label: string; unit?: string; value: string; onChange: (v: string) => void; step?: string; min?: number; id: string; hint?: string }) {
  return (
    <label htmlFor={id} className="block">
      <span className="mb-1.5 block text-[12.5px] font-medium text-dim">{label}</span>
      <span className="flex h-11 items-center rounded-lg border border-line bg-bg-sunken transition-colors focus-within:border-text/40 focus-within:bg-panel hover:border-line-strong">
        <input
          id={id}
          inputMode="decimal"
          type="number"
          step={step}
          min={min}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="tnum h-full w-full min-w-0 bg-transparent px-3 text-[15px] text-text outline-none placeholder:text-faint"
          placeholder="0"
        />
        {unit && <span className="pr-3 text-[13px] text-faint">{unit}</span>}
      </span>
      {hint && <span className="mt-1 block text-[11.5px] text-faint">{hint}</span>}
    </label>
  );
}
