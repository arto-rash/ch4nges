"use client";

import type { FeatureCollection, Point } from "geojson";
import { ChevronDown } from "lucide-react";
import { useMemo, useState } from "react";
import { Slider, Switch } from "@/components/ui/controls";
import { Segmented } from "@/components/ui/segmented";
import { Tip } from "@/components/ui/tip";
import { cn } from "@/lib/cn";
import { num } from "@/lib/format";
import { t } from "@/lib/i18n";
import type { Region, Sheet, WellStatus } from "@/lib/types";
import { WORLD, useExplore } from "./store";
import { useQuery } from "@tanstack/react-query";
import { WORLD_HEX, WORLD_STATS, WORLD_STATUSES, type WorldStatus } from "@/components/map/world-wells";
import { useTheme } from "@/lib/theme";
import type { WellProps } from "./use-wells";

const LIST: WellStatus[] = ["candidate", "confirmed", "monitored", "plugged", "verified", "dismissed"];

export function FiltersPanel({
  regions,
  sheets,
  counts,
  inView,
  loading,
  onRegion,
}: {
  regions: Region[];
  sheets: Sheet[];
  counts: FeatureCollection<Point, WellProps> | undefined;
  inView: number | null;
  loading: boolean;
  onRegion: (slug: string) => void;
}) {
  const st = useExplore();
  const [open, setOpen] = useState(true);
  const region = regions.find((r) => r.slug === st.region);
  // Counts for the selected region only.
  const byStatus = useMemo(() => {
    const c: Partial<Record<WellStatus, number>> = {};
    const [w, s, e, n] = region?.bounds ?? [-180, -90, 180, 90];
    counts?.features.forEach((f) => {
      const [x, y] = f.geometry.coordinates;
      if (x >= w && x <= e && y >= s && y <= n) c[f.properties.status] = (c[f.properties.status] ?? 0) + 1;
    });
    return c;
  }, [counts, region]);
  const year = sheets[0]?.year ?? 1954;
  const regionCount = useMemo(() => {
    if (!region || !counts) return 0;
    const [w, s, e, n] = region.bounds;
    return counts.features.filter((f) => {
      const [x, y] = f.geometry.coordinates;
      return x >= w && x <= e && y >= s && y <= n;
    }).length;
  }, [region, counts]);

  return (
    <section
      aria-label={t("explore.layers")}
      className="absolute top-3 left-3 z-10 flex max-h-[calc(100%-24px)] w-[min(312px,calc(100%-24px))] flex-col overflow-hidden rounded-xl border border-line bg-panel shadow-xl shadow-black/10"
    >
      <header className="flex items-center justify-between gap-3 border-b border-line py-2.5 pr-2.5 pl-4">
        <div className="flex min-w-0 items-baseline gap-3">
          <h1 className="font-display text-[22px]">{t("explore.title")}</h1>
          <span className="tnum text-[13px] text-faint" aria-live="polite" title={t("explore.showing", { n: num(inView ?? 0) })}>
            {loading ? "…" : num(inView ?? 0)}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={t("explore.layers")}
          className="grid size-8 place-items-center rounded-lg text-dim hover:bg-panel-hover hover:text-text"
        >
          <ChevronDown className={cn("size-4 transition-transform", !open && "-rotate-90")} />
        </button>
      </header>

      {open && (
        <div className="overflow-y-auto">
          <Section>
            <div role="radiogroup" aria-label={t("explore.region")} className="grid grid-cols-2 gap-px border border-line bg-line">
              {[{ value: WORLD, label: t("explore.world") }, ...regions.map((r) => ({ value: r.slug, label: r.name }))].map((o) => {
                const on = st.region === o.value;
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => onRegion(o.value)}
                    className={cn("h-9 truncate px-2 text-[13px] transition-colors", on ? "bg-fill text-fill-text" : "bg-panel text-dim hover:text-text")}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
            {!loading && (counts?.features.length ?? 0) > 0 && region && regionCount === 0 && <p className="mt-2.5 text-[13px] text-dim">{t("explore.noWells")}</p>}
          </Section>

          <Section>
            <Segmented
              label={t("explore.basemap")}
              value={st.basemap}
              onChange={(v) => st.set({ basemap: v })}
              options={[
                { value: "map", label: t("explore.map") },
                { value: "satellite", label: t("explore.satellite") },
              ]}
              className="w-full"
              size="sm"
            />
            <Row
              id="overlay"
              label={t("explore.historical").replace("1954", String(year))}
              checked={st.overlay}
              onChange={(v) => st.set({ overlay: v })}
              disabled={sheets.length === 0}
            />
            {st.overlay && (
              <div className="mt-1 flex items-center gap-3 pl-0.5">
                <Slider label={t("explore.opacity")} value={Math.round(st.opacity * 100)} onChange={(v) => st.set({ opacity: v / 100 })} />
                <span className="tnum w-9 text-right text-[12px] text-dim">{Math.round(st.opacity * 100)}%</span>
              </div>
            )}
          </Section>

          <Section>
            <h2 className="eyebrow mb-2">{t("explore.foundGroup")}</h2>
            <ul className="-mx-1.5 flex flex-col">
              {LIST.map((s) => {
                const on = st.statuses.includes(s);
                return (
                  <li key={s}>
                    <Tip content={t(`statusHint.${s}`)} side="right">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={on}
                        onClick={() => st.toggleStatus(s)}
                        className={cn("flex h-8 w-full items-center gap-2.5 rounded-md px-1.5 text-[14px] transition-colors hover:bg-panel-hover", !on && "text-faint")}
                      >
                        <span className={cn("grid size-4 place-items-center rounded border", on ? "border-transparent" : "border-line-strong")} style={on ? { background: `var(--st-${s})` } : undefined}>
                          {on && <svg viewBox="0 0 12 12" className="size-2.5 text-bg" aria-hidden><path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                        </span>
                        <span className="flex-1 text-left">{t(`status.${s}`)}</span>
                        <span className="tnum text-[12px] text-faint">{num(byStatus[s] ?? 0)}</span>
                      </button>
                    </Tip>
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 flex items-center gap-3">
              <span className="shrink-0 text-[13px] text-dim">{t("explore.risk")}</span>
              <Slider label={t("explore.minRisk")} value={st.minRisk} onChange={(v) => st.set({ minRisk: v })} step={5} />
              <span className="tnum w-9 text-right text-[13px] text-dim">≥ {st.minRisk}</span>
            </div>
          </Section>

          <Section last>
            <h2 className="eyebrow">{t("explore.recordGroup")}</h2>
            <Row id="registry" label={t("explore.registryLayer")} checked={st.registry} onChange={(v) => st.set({ registry: v })} />
            {st.registry && <WorldLegend />}
            <Row id="fields" label={t("world.fieldsLayer")} checked={st.fields} onChange={(v) => st.set({ fields: v })} />
            <Row id="flares" label={t("world.flaresLayer")} checked={st.flares} onChange={(v) => st.set({ flares: v })} />
          </Section>
        </div>
      )}
    </section>
  );
}

type WorldStats = { total: number; orphan: number; countries: number; status: Record<WorldStatus, number> };

/** Registered wells worldwide by status, with totals from the tile build. */
function WorldLegend() {
  const st = useExplore();
  const [theme] = useTheme();
  const stats = useQuery({ queryKey: ["world-stats"], queryFn: () => fetch(WORLD_STATS).then((r) => (r.ok ? (r.json() as Promise<WorldStats>) : null)), staleTime: Infinity });
  return (
    <div className="mt-3">
      {stats.data && <p className="mb-2 text-[12.5px] text-dim">{t("world.summary", { n: num(stats.data.total), c: num(stats.data.countries) })}</p>}
      <ul className="-mx-1.5 flex flex-col">
        {WORLD_STATUSES.map((s) => {
          const on = st.world.includes(s);
          return (
            <li key={s}>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => st.toggleWorld(s)}
                className={cn("flex h-8 w-full items-center gap-2.5 px-1.5 text-[14px] transition-colors hover:bg-panel-hover", !on && "text-faint")}
              >
                <span className="grid size-4 place-items-center">
                  <span className={cn("size-2.5 rounded-full", !on && "opacity-30")} style={{ background: WORLD_HEX[theme][s] }} />
                </span>
                <span className="flex-1 text-left">{t(`world.status.${s}`)}</span>
                <span className="tnum text-[12px] text-faint">{stats.data ? num(stats.data.status[s] ?? 0) : ""}</span>
              </button>
            </li>
          );
        })}
        <li className="flex h-8 items-center gap-2.5 px-1.5 text-[14px] text-dim">
          <span className="grid size-4 place-items-center">
            <span className="size-2.5 rounded-full border border-text" />
          </span>
          <span className="flex-1">{t("world.orphanRing")}</span>
          <span className="tnum text-[12px] text-faint">{stats.data ? num(stats.data.orphan) : ""}</span>
        </li>
      </ul>
    </div>
  );
}

function Section({ children, last }: { children: React.ReactNode; last?: boolean }) {
  return <div className={cn("px-4 py-3.5", !last && "border-b border-line")}>{children}</div>;
}

function Row({ id, label, checked, onChange, disabled }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className={cn("mt-3 flex items-center gap-3", disabled && "opacity-50")}>
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer text-[14px]">
        {label}
      </label>
      <Switch id={id} label={label} checked={checked} onChange={(v) => !disabled && onChange(v)} />
    </div>
  );
}
