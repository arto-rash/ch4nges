"use client";

/* eslint-disable @next/next/no-img-element */
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Wordmark } from "@/components/shell/brand";
import { buttonClass } from "@/components/ui/button";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { distance, leak, num } from "@/lib/format";
import { t } from "@/lib/i18n";
import type { DeviceRow, WellDetail } from "@/lib/types";

type Headline = { sheets: number; symbols: number; matched: number; registry_wells: number; candidates: number; dismissed?: number; random_min?: number | null; random_max?: number | null; year_min?: number; year_max?: number; regions?: string[] };

export function Home() {
  const headline = useQuery({ queryKey: ["headline"], queryFn: () => api<Headline>("headline") });
  const urgent = useQuery({ queryKey: ["wells", "urgent"], queryFn: () => api<{ data: WellDetail[] }>("wells/urgent?limit=4").then((r) => r.data) });
  const devices = useQuery({ queryKey: ["devices"], queryFn: () => api<{ data: DeviceRow[] }>("devices").then((r) => r.data), refetchInterval: 15_000 });
  const h = headline.data;
  const matchRate = h ? Math.round((h.matched / h.symbols) * 100) : null;

  return (
    <div className="bg-bg text-text">
      <Hero h={h} matchRate={matchRate} />
      <Record h={h} matchRate={matchRate} specimen={urgent.data?.[0]} />
      <MapStrip />
      <WorldBand />
      <Urgent wells={urgent.data} total={h?.candidates} />
      <Sentinel devices={devices.data} />
      <Absheron />
      <Footer />
    </div>
  );
}

/* ─────────────── Hero: Michon's 1898 Baku film ─────────────── */

function Hero({ h, matchRate }: { h?: Headline; matchRate: number | null }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => (still.matches ? v.pause() : v.play().catch(() => null));
    apply();
    still.addEventListener("change", apply);
    return () => still.removeEventListener("change", apply);
  }, []);

  return (
    <section className="relative flex h-[100dvh] max-h-[1000px] min-h-[640px] flex-col justify-end overflow-hidden bg-[#0b0b0c] text-white">
      <video
        ref={video}
        className="absolute inset-0 size-full object-cover object-[50%_40%] opacity-90"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        poster="/media/hero-1897-poster.jpg"
        aria-hidden
      >
        <source src="/media/hero-1897.webm" type="video/webm" />
        <source src="/media/hero-1897.mp4" type="video/mp4" />
      </video>
      {/* legibility only: darken the top under the nav and the bottom under the type */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(8,8,9,.6)_0%,rgba(8,8,9,0)_24%,rgba(8,8,9,0)_42%,rgba(8,8,9,.88)_100%)]" />

      {/* text over film is solid white; a soft shadow keeps it readable on the light smoke */}
      <div className="relative [text-shadow:0_1px_14px_rgba(0,0,0,0.28)]">
        <div className="wrap pb-14 lg:pb-16">
          <div className="flex items-center gap-4 text-white">
            <i className="block h-px w-10 bg-[#e8a23a]" />
            <span className="eyebrow !text-white">{t("home.heroKicker")}</span>
          </div>
          <h1 className="mt-7 font-display text-[clamp(44px,6vw,86px)] font-light text-balance">{t("home.heroTitle")}</h1>
          <p className="mt-4 font-display text-[clamp(20px,2.2vw,30px)] text-white">{t("home.heroSub")}</p>
          <div className="mt-10 flex flex-wrap items-center gap-x-9 gap-y-4">
            <Link href="/map" className="inline-flex h-12 items-center gap-4 border border-white px-7 text-[11px] font-medium tracking-[0.22em] uppercase transition-colors duration-300 hover:bg-white hover:text-[#111213]">
              {t("home.openExplore")}
              <ArrowRight className="size-4" strokeWidth={1.5} />
            </Link>
            <a href="#urgent" className="border-b border-white/70 pb-1 text-[11px] font-medium tracking-[0.22em] text-white uppercase transition-colors hover:border-white hover:text-white">
              {t("home.urgentLink")}
            </a>
          </div>
        </div>

        <div className="border-t border-white/15 bg-[rgba(8,8,9,.35)] backdrop-blur-[2px]">
          <div className="wrap grid grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <Spec lead value={h ? num(h.candidates) : "–"} label={t("home.offRecord")} />
            <Spec value={h ? num(h.symbols) : "–"} label={t("home.symbolsRead")} />
            <Spec value={matchRate !== null ? `${matchRate}%` : "–"} label={t("home.registryMatch")} />
            <Spec value={h ? num(h.registry_wells) : "–"} label={t("home.registered")} />
          </div>
        </div>
      </div>
      <div className="absolute inset-x-0 top-[96px] hidden lg:block">
        <div className="wrap text-right text-[10.5px] tracking-[0.18em] text-white uppercase">{t("home.filmCredit")}</div>
      </div>
    </section>
  );
}

function Spec({ value, label, lead }: { value: string; label: string; lead?: boolean }) {
  return (
    <div className={cn("flex min-w-0 items-end gap-3.5 py-6 lg:py-7", lead ? "col-span-2 lg:col-span-1 lg:pr-8" : "border-white/15 pr-4 lg:border-l lg:pl-8 [&:nth-child(2)]:border-l-0 lg:[&:nth-child(2)]:border-l")}>
      <span className={cn("numeral whitespace-nowrap", lead ? "text-[clamp(56px,6vw,84px)]" : "text-[clamp(34px,3.6vw,52px)]")}>{value}</span>
      {lead && <span className="numeral text-[clamp(36px,3.6vw,52px)] text-[#e8a23a]">/</span>}
      <span className={cn("pb-1 text-[10.5px] leading-snug tracking-[0.2em] uppercase", lead ? "max-w-[11ch] text-white" : "max-w-[14ch] text-white")}>{label}</span>
    </div>
  );
}

/* ─────────────── The record (light) ─────────────── */

function Record({ h, matchRate, specimen }: { h?: Headline; matchRate: number | null; specimen?: WellDetail }) {
  const rows: [string, React.ReactNode, string?][] = [
    [t("home.rowSheets"), h ? `${h.sheets} ${t("home.usgsSheets")}` : "–", h?.year_min ? `${h.year_min}–${h.year_max}` : undefined],
    [t("home.rowFields"), h?.regions?.length ? `${h.regions.length} ${t("home.regionsIn")}` : "–", h?.regions?.join(", ")],
    [t("home.rowSymbols"), h ? num(h.symbols) : "–"],
    [t("home.rowMatch"), matchRate !== null ? `${matchRate}%` : "–"],
    [t("home.rowRandom"), h?.random_min != null && h?.random_max != null ? `${Math.round(h.random_min * 100)}–${Math.round(h.random_max * 100)}%` : "–"],
    [t("home.rowReviewed"), h?.dismissed != null ? num(h.dismissed) : "–", t("home.rowReviewedNote")],
  ];
  return (
    <section data-theme="light" className="bg-[#e9ebea] py-[clamp(96px,11vw,152px)] text-[#111213]">
      <div className="wrap grid gap-16 lg:grid-cols-12 lg:gap-6">
        <div className="lg:col-span-5 lg:pr-10">
          <div className="eyebrow">{t("home.recordKicker")}</div>
          <h2 className="mt-7 font-display text-[clamp(32px,3.6vw,52px)]">
            {t("home.recordTitleA")} <span className="text-[#a9660f]">{t("home.recordTitleB")}</span>
          </h2>
          {specimen && (
            <figure className="mt-12 grid max-w-[380px] grid-cols-[132px_1fr] items-center gap-6">
              <div className="relative aspect-square overflow-hidden bg-[#f2ead8]">
                <img src={`/api/wells/${specimen.code}/crop`} alt={t("well.mapCropAlt", { year: specimen.detection?.sheet?.year ?? 1954 })} className="size-full scale-[1.35] object-cover" />
                <span className="absolute top-1/2 left-1/2 size-9 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#a9660f]" aria-hidden />
              </div>
              <figcaption className="text-[14px] leading-relaxed text-[#55595d]">
                <span className="block text-[#111213]">{specimen.name}</span>
                {t("home.specimenCaption", { sheet: specimen.detection?.sheet?.name ?? "", year: specimen.detection?.sheet?.year ?? 1954 })}
              </figcaption>
            </figure>
          )}
          <Link href="/detector" className="mt-12 inline-flex items-center gap-3 border-b border-[#111213]/30 pb-1 text-[11px] font-medium tracking-[0.22em] uppercase hover:border-[#111213]">
            {t("home.howDetector")}
            <ArrowRight className="size-4" strokeWidth={1.5} />
          </Link>
        </div>
        <dl className="border-t border-[#111213] lg:col-span-7">
          {rows.map(([k, v, small]) => (
            <div key={k} className="grid grid-cols-[1fr_auto] items-baseline gap-6 border-b border-[#111213]/15 py-5">
              <dt className="text-[10.5px] tracking-[0.2em] text-[#6a6d70] uppercase">{k}</dt>
              <dd className="text-right font-display text-[clamp(20px,1.9vw,26px)]">
                {v}
                {small && <small className="mt-0.5 block font-sans text-[13px] text-[#6a6d70]">{small}</small>}
              </dd>
            </div>
          ))}
          <div className="grid grid-cols-[1fr_auto] items-end gap-6 pt-7">
            <dt className="text-[10.5px] tracking-[0.2em] uppercase">{t("home.offRecord")}</dt>
            <dd className="text-right">
              <span className="numeral text-[clamp(56px,5.6vw,80px)]">{h ? num(h.candidates) : "–"}</span>
              <span className="mt-3 block h-[2px] w-full bg-[#e8a23a]" />
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

/* ─────────────── The sheet itself ─────────────── */

function MapStrip() {
  return (
    <section className="relative h-[clamp(340px,44vw,600px)] overflow-hidden bg-[#efe6d3]">
      <img src="/media/kern-1954-map.jpg" alt={t("home.mapAlt")} className="size-full object-cover object-[50%_55%]" />
      <div className="absolute inset-x-0 bottom-0 bg-[linear-gradient(0deg,rgba(17,18,19,.66),rgba(17,18,19,0))] pt-20 pb-6 text-white">
        <div className="wrap flex flex-wrap justify-between gap-4 text-[10.5px] tracking-[0.2em] uppercase">
          <span>{t("home.mapCaptionA")}</span>
          <span className="text-white/70">{t("home.mapCaptionB")}</span>
        </div>
      </div>
    </section>
  );
}

/* ─────────────── The record that does exist: wells worldwide ─────────────── */

type WorldStats = { total: number; orphan: number; countries: number; status: { abandoned: number; inactive: number } };
type InfraStats = { fields: number; platforms: number; flares: number; azerbaijan: { fields?: number; platforms?: number } };

function WorldBand() {
  const wells = useQuery({ queryKey: ["world-stats"], queryFn: () => fetch("/tiles/wells-stats.json").then((r) => (r.ok ? (r.json() as Promise<WorldStats>) : null)), staleTime: Infinity });
  const infra = useQuery({ queryKey: ["infra-stats"], queryFn: () => fetch("/tiles/infra-stats.json").then((r) => (r.ok ? (r.json() as Promise<InfraStats>) : null)), staleTime: Infinity });
  const w = wells.data;
  const f = infra.data;
  if (!w) return null;
  return (
    <section className="bg-[#0e0f10] py-[clamp(96px,11vw,152px)] text-white">
      <div className="wrap">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-6">
          <div className="lg:col-span-5 lg:pr-10">
            <div className="eyebrow !text-white/55">{t("home.worldKicker")}</div>
            <h2 className="mt-6 font-display text-[clamp(32px,3.6vw,52px)]">{t("home.worldTitle")}</h2>
            <p className="mt-5 max-w-[38ch] text-[15px] leading-relaxed text-white/60">{t("home.worldBody", { c: num(w.countries) })}</p>
            <Link href="/map" className="mt-9 inline-flex items-center gap-3 border-b border-white/30 pb-1 text-[11px] font-medium tracking-[0.22em] text-white/80 uppercase hover:border-white hover:text-white">
              {t("home.openWorld")}
              <ArrowRight className="size-4" strokeWidth={1.5} />
            </Link>
          </div>
          <dl className="grid grid-cols-2 border-t border-white/80 lg:col-span-7">
            <WorldCell value={num(w.total)} label={t("home.worldWells")} />
            <WorldCell value={num(w.status.abandoned)} label={t("home.worldAbandoned")} accent right />
            <WorldCell value={num(w.orphan)} label={t("home.worldOrphan")} />
            <WorldCell value={f ? num(f.fields) : "–"} label={t("home.worldFields")} right />
          </dl>
        </div>
        {f?.azerbaijan && (
          <p className="mt-12 border-t border-white/10 pt-6 text-[14px] text-white/55">
            {t("home.worldAzerbaijan", { f: num(f.azerbaijan.fields ?? 0), p: num(f.azerbaijan.platforms ?? 0) })}
          </p>
        )}
      </div>
    </section>
  );
}

function WorldCell({ value, label, accent, right }: { value: string; label: string; accent?: boolean; right?: boolean }) {
  return (
    <div className={cn("border-b border-white/15 py-7", right ? "border-l pl-6 lg:pl-8" : "pr-6")}>
      <dd className={cn("numeral text-[clamp(40px,4.6vw,68px)]", accent && "text-[#e8a23a]")}>{value}</dd>
      <dt className="mt-4 text-[10.5px] tracking-[0.2em] text-white/55 uppercase">{label}</dt>
    </div>
  );
}

/* ─────────────── Four to visit first (dark) ─────────────── */

function Urgent({ wells, total }: { wells?: WellDetail[]; total?: number }) {
  const [first, ...rest] = wells ?? [];
  return (
    <section id="urgent" className="bg-[#17181a] pt-[clamp(96px,11vw,152px)] pb-[clamp(64px,8vw,112px)] text-white">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="eyebrow !text-[#e8a23a]">{t("home.urgentKicker")}</div>
            <h2 className="mt-6 font-display text-[clamp(32px,3.6vw,52px)]">{t("home.urgentTitle")}</h2>
          </div>
          <Link href="/map" className="inline-flex items-center gap-3 border-b border-white/30 pb-1 text-[11px] font-medium tracking-[0.22em] text-white/80 uppercase hover:border-white hover:text-white">
            {t("home.allInExplore", { n: total ? num(total) : "" })}
            <ArrowRight className="size-4" strokeWidth={1.5} />
          </Link>
        </div>

        {first ? (
          <div className="mt-16 grid gap-12 lg:grid-cols-12 lg:gap-6">
            <figure className="relative aspect-square overflow-hidden bg-[#f2ead8] lg:col-span-7">
              <img src={`/api/wells/${first.code}/crop?size=240`} alt={t("well.mapCropAlt", { year: first.detection?.sheet?.year ?? 1954 })} className="size-full object-cover" />
              <svg className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 100 100" aria-hidden>
                <circle cx="50" cy="50" r="6" fill="none" stroke="#e8a23a" strokeWidth=".4" />
                <path d="M50 0v42M50 58v42M0 50h42M58 50h42" stroke="#e8a23a" strokeWidth=".16" opacity=".75" />
              </svg>
              <span className="absolute top-5 right-5 bg-[#f5f5f3]/90 px-3 py-2 text-[10px] tracking-[0.2em] text-[#111213] uppercase">{t("home.asPrinted", { year: first.detection?.sheet?.year ?? 1954 })}</span>
              <span className="absolute bottom-5 left-5 bg-[#f5f5f3]/90 px-3 py-2 text-[10px] tracking-[0.2em] text-[#111213] uppercase">{first.detection?.sheet?.name} {t("home.sheet")}</span>
            </figure>
            <div className="flex flex-col lg:col-span-5 lg:pl-10">
              <div className="eyebrow !text-white/55">01 · {first.region?.name}</div>
              <h3 className="mt-4 font-display text-[clamp(40px,4.4vw,64px)]">{first.name}</h3>
              <div className="mt-10 flex items-end gap-4">
                <span className="numeral text-[clamp(96px,10vw,148px)]">{first.risk}</span>
                <span className="pb-2 text-[10.5px] leading-relaxed tracking-[0.2em] text-white/55 uppercase">
                  <span className="block font-display text-[22px] font-extralight tracking-normal text-white/45 normal-case">/100</span>
                  {t("explore.risk")}
                </span>
              </div>
              <Meter value={first.risk ?? 0} />
              <dl className="mt-10 grid grid-cols-2 border-t border-white/15">
                <SpecCell value={first.nearest_building_m !== null ? Math.round(first.nearest_building_m) : "–"} unit="m" label={t("home.fromHomes")} />
                <SpecCell value={first.nearest_water_m !== null ? Math.round(first.nearest_water_m) : "–"} unit="m" label={t("home.fromWater")} right />
                <SpecCell value={first.detection?.confidence ? Math.round(first.detection.confidence * 100) : "–"} unit="%" label={t("home.mapMatch")} />
                <SpecCell value={first.detection?.nearest_registry_m ? Math.round(first.detection.nearest_registry_m) : "–"} unit="m" label={t("home.nearestRegistered")} right />
              </dl>
              <div className="mt-auto flex flex-wrap items-center gap-x-8 gap-y-4 pt-10">
                <Link href={`/field?well=${first.code}`} className="inline-flex h-12 items-center gap-4 border border-white px-7 text-[11px] font-medium tracking-[0.22em] uppercase transition-colors duration-300 hover:bg-white hover:text-[#111213]">
                  {t("home.planVisit")}
                  <ArrowRight className="size-4" strokeWidth={1.5} />
                </Link>
                <Link href={`/wells/${first.code}`} className="border-b border-white/30 pb-1 text-[11px] font-medium tracking-[0.22em] text-white/80 uppercase hover:border-white hover:text-white">
                  {t("explore.openDossier")}
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-16 aspect-[2/1] animate-pulse bg-white/5" />
        )}

        {rest.length > 0 && (
          <div className="mt-24 grid border-t border-white/15 md:grid-cols-3">
            {rest.map((w, i) => (
              <Link key={w.code} href={`/wells/${w.code}`} className={cn("group pt-9 pb-4 md:px-8", i === 0 ? "md:pl-0" : "border-t border-white/15 md:border-t-0 md:border-l")}>
                <div className="text-[10.5px] tracking-[0.2em] text-white/50 uppercase">0{i + 2} · {w.field}</div>
                <div className="mt-3 font-display text-[28px] transition-colors group-hover:text-[#e8a23a]">{w.name}</div>
                <div className="mt-6 flex items-end gap-3">
                  <span className="numeral text-[64px]">{w.risk}</span>
                  <span className="pb-1.5 text-[10.5px] tracking-[0.2em] text-white/50 uppercase">/100 {t("explore.risk")}</span>
                </div>
                <Meter value={w.risk ?? 0} />
                <dl className="mt-6 text-[14px]">
                  <div className="flex justify-between border-b border-white/10 py-2.5"><dt className="text-white/55">{t("home.fromHomes")}</dt><dd className="tnum">{distance(w.nearest_building_m)}</dd></div>
                  <div className="flex justify-between py-2.5"><dt className="text-white/55">{t("home.fromWater")}</dt><dd className="tnum">{distance(w.nearest_water_m)}</dd></div>
                </dl>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function Meter({ value }: { value: number }) {
  return (
    <div className="relative mt-6 h-px bg-white/15" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-label={t("explore.risk")}>
      <i className="absolute top-[-1px] left-0 block h-[3px] bg-[#e8a23a]" style={{ width: `${value}%` }} />
    </div>
  );
}

function SpecCell({ value, unit, label, right }: { value: React.ReactNode; unit: string; label: string; right?: boolean }) {
  return (
    <div className={cn("border-b border-white/15 py-5", right ? "border-l pl-6" : "pr-6")}>
      <dd className="font-display text-[clamp(28px,2.6vw,36px)]">
        {value}
        <small className="ml-1 text-[.5em] text-white/60">{unit}</small>
      </dd>
      <dt className="mt-2.5 text-[10.5px] tracking-[0.2em] text-white/55 uppercase">{label}</dt>
    </div>
  );
}

/* ─────────────── Sentinel (light, simulated) ─────────────── */

function Sentinel({ devices }: { devices?: DeviceRow[] }) {
  const sour = devices?.find((d) => d.scenario === "sour");
  const high = devices?.find((d) => d.scenario === "steady" && (d.last_reading?.leak_rate_gph ?? 0) > 1.5) ?? devices?.find((d) => d.scenario === "spike");
  return (
    <section data-theme="light" className="bg-[#f5f5f3] py-[clamp(96px,11vw,152px)] text-[#111213]">
      <div className="wrap grid gap-14 lg:grid-cols-12 lg:gap-6">
        <div className="lg:col-span-4">
          <div className="eyebrow">{t("home.sentinelKicker")}</div>
          <h2 className="mt-6 font-display text-[clamp(32px,3.2vw,46px)]">{t("home.sentinelTitle")}</h2>
          <p className="mt-5 max-w-[34ch] text-[15px] leading-relaxed text-[#55595d]">{t("home.sentinelBody")}</p>
          <Link href="/monitoring" className="mt-9 inline-flex items-center gap-3 border-b border-[#111213]/30 pb-1 text-[11px] font-medium tracking-[0.22em] uppercase hover:border-[#111213]">
            {t("home.openMonitoring")}
            <ArrowRight className="size-4" strokeWidth={1.5} />
          </Link>
        </div>
        <div className="grid border-t border-[#111213] sm:grid-cols-2 lg:col-span-8">
          <Gauge
            label={t("monitoring.scenario.sour" as never)}
            value={sour?.last_reading?.h2s_ppm ?? null}
            unit="ppm H₂S"
            limit={10}
            max={20}
            note={t("home.limitH2s")}
          />
          <Gauge
            label={high?.scenario ? t(`monitoring.scenario.${high.scenario}` as never) : t("monitoring.chartLeak")}
            value={high?.last_reading?.leak_rate_gph ?? null}
            unit="g/h"
            limit={5}
            max={10}
            note={t("home.limitLeak")}
            border
          />
        </div>
      </div>
    </section>
  );
}

function Gauge({ label, value, unit, limit, max, note, border }: { label: string; value: number | null; unit: string; limit: number; max: number; note: string; border?: boolean }) {
  const over = value !== null && value > limit;
  return (
    <div className={cn("py-8 sm:px-8", border ? "border-t border-[#111213]/15 sm:border-t-0 sm:border-l" : "sm:pl-0")}>
      <div className="flex justify-between text-[10.5px] tracking-[0.2em] uppercase">
        <span className="text-[#6a6d70]">{label}</span>
        <span className="text-[#a9660f]">{t("app.simulated")}</span>
      </div>
      <div className="mt-6 flex items-end gap-3">
        <span className="numeral text-[clamp(72px,7vw,104px)]">{value === null ? "–" : unit.startsWith("g") ? leak(value) : value.toFixed(1)}</span>
        <span className="pb-2 text-[15px] text-[#55595d]">{unit}</span>
      </div>
      <div className="relative mt-8 h-px bg-[#111213]/20">
        <i className="absolute top-[-1px] left-0 block h-[3px] bg-[#111213]" style={{ width: `${Math.min(100, ((value ?? 0) / max) * 100)}%` }} />
        <span className="absolute -top-3 h-[22px] w-px bg-[#c63a2c]" style={{ left: `${(limit / max) * 100}%` }} />
        <span className="absolute -top-7 text-[10px] tracking-[0.16em] text-[#c63a2c] uppercase" style={{ left: `calc(${(limit / max) * 100}% + 6px)` }}>
          {t("home.limit")} {limit}
        </span>
      </div>
      <p className={cn("mt-5 text-[14px]", over ? "text-[#111213]" : "text-[#55595d]")}>{over ? note : t("home.withinLimit")}</p>
    </div>
  );
}

/* ─────────────── Absheron ─────────────── */

function Absheron() {
  return (
    <section className="relative min-h-[clamp(560px,62vw,820px)] overflow-hidden bg-[#c9b48f] text-[#111213]">
      <img src="/media/baku-derricks-1911.jpg" alt={t("home.paintingAlt")} className="absolute inset-0 size-full object-cover object-[30%_60%]" />
      <div className="relative wrap flex min-h-[clamp(560px,62vw,820px)] items-start py-[clamp(72px,9vw,128px)]">
        <div className="ml-auto max-w-[460px] bg-[#f5f5f3]/88 p-8 backdrop-blur-[2px] lg:p-10">
          <div className="eyebrow !text-[#6a6d70]">{t("home.absheronKicker")}</div>
          <h2 className="mt-5 font-display text-[clamp(32px,3.4vw,48px)]">{t("home.absheronTitle")}</h2>
          <p className="mt-4 text-[10.5px] leading-loose tracking-[0.2em] uppercase">Balakhani · Sabunchu · Ramana · Surakhani · Bibiheybat</p>
          <p className="mt-5 text-[15px] leading-relaxed text-[#55595d]">{t("home.absheronBody")}</p>
          <Link href="/map?region=absheron" className="mt-8 inline-flex items-center gap-3 border-b border-[#111213]/30 pb-1 text-[11px] font-medium tracking-[0.22em] uppercase hover:border-[#111213]">
            {t("home.openAbsheron")}
            <ArrowRight className="size-4" strokeWidth={1.5} />
          </Link>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-6">
        <div className="wrap text-right text-[10.5px] tracking-[0.18em] text-[#111213]/70 uppercase">{t("home.paintingCredit")}</div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-[#0e0f10] py-16 text-white">
      <div className="wrap">
        <div className="flex flex-wrap items-start justify-between gap-10">
          <div>
            <Wordmark className="w-[120px]" />
            <p className="mt-4 text-[14px] text-white/60">{t("app.tagline")}</p>
          </div>
          <nav className="flex flex-wrap gap-x-8 gap-y-3 text-[11px] font-medium tracking-[0.22em] text-white/70 uppercase">
            {(["/map", "/detector", "/field", "/monitoring", "/impact"] as const).map((href, i) => (
              <Link key={href} href={href} className="hover:text-white">
                {t((["nav.explore", "nav.detector", "nav.field", "nav.monitoring", "nav.impact"] as const)[i])}
              </Link>
            ))}
          </nav>
        </div>
        <div className="mt-14 flex flex-wrap justify-between gap-4 border-t border-white/10 pt-6 text-[12px] text-white/45">
          <span>{t("home.footerTeam")}</span>
          <span>{t("home.footerCredits")}</span>
        </div>
      </div>
    </footer>
  );
}
