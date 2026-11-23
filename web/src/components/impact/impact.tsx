"use client";

import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Panel, Skeleton } from "@/components/ui/panel";
import { api } from "@/lib/api";
import { num } from "@/lib/format";
import { t } from "@/lib/i18n";
import { DECIDERS, can, useSession } from "@/lib/session";
import type { WellStatus } from "@/lib/types";

interface ImpactData {
  wells: { by_status: Partial<Record<WellStatus, number>>; candidates: number; confirmed_or_later: number; sealed: number };
  sheets: number;
  measured: { plugged_with_readings: number; g_per_hour: number; t_ch4_per_year: number; t_co2e_per_year: number };
  modelled: {
    basis_wells: number;
    central: { t_ch4_per_year: number; t_co2e_per_year: number; cars: number };
    low: { t_ch4_per_year: number; t_co2e_per_year: number; cars: number };
    assumptions: string[];
  };
  regions: { slug: string; name: string; wells: number; candidates: number; sealed: number }[];
  detector: { slug: string; name: string; year: number; metrics: { detections: number } | null }[];
}

export function Impact() {
  const { data: user } = useSession();
  const { data, isLoading } = useQuery({ queryKey: ["impact"], queryFn: () => api<{ data: ImpactData }>("impact").then((r) => r.data) });

  if (isLoading || !data) return <div className="wrap pt-12 pb-20 lg:pt-16"><Skeleton className="h-12 w-56" /><Skeleton className="mt-8 h-72" /></div>;

  const s = data.wells.by_status;
  const symbols = data.detector.reduce((a, d) => a + (d.metrics?.detections ?? 0), 0);
  const steps: { label: string; value: number; color: string }[] = [
    { label: t("detector.detections"), value: symbols, color: "var(--text-faint)" },
    { label: t("status.candidate"), value: s.candidate ?? 0, color: "var(--st-candidate)" },
    { label: t("status.confirmed"), value: data.wells.confirmed_or_later, color: "var(--st-confirmed)" },
    { label: t("status.monitored"), value: s.monitored ?? 0, color: "var(--st-monitored)" },
    { label: t("impact.sealed"), value: data.wells.sealed, color: "var(--st-verified)" },
  ];
  const maxV = Math.max(...steps.map((x) => x.value), 1);

  return (
    <div className="wrap pt-12 pb-20 lg:pt-16">
      <PageHeader kicker={t("impact.kicker")} title={t("impact.title")} />

      <section className="mt-12 border-t border-text/80">
        <h2 className="sr-only">{t("impact.funnel")}</h2>
        <ol>
          {steps.map((st) => (
            <li key={st.label} className="grid grid-cols-[110px_1fr_auto] items-center gap-5 border-b border-line py-5 sm:grid-cols-[180px_1fr_120px]">
              <span className="text-[10.5px] tracking-[0.2em] text-dim uppercase">{st.label}</span>
              <span className="relative h-px bg-line-strong">
                <span className="absolute top-[-1px] left-0 block h-[3px]" style={{ width: `${Math.max(0.6, Math.sqrt(st.value / maxV) * 100)}%`, background: st.color }} />
              </span>
              <span className="numeral text-right text-[clamp(30px,3vw,44px)]">{num(st.value)}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-24 grid gap-16 lg:grid-cols-12 lg:gap-6">
        <section className="lg:col-span-4 lg:pr-10">
          <div className="eyebrow">{t("impact.measured")}</div>
          {data.measured.plugged_with_readings > 0 ? (
            <>
              <div className="mt-6 flex items-end gap-3">
                <span className="numeral text-[clamp(72px,7vw,104px)]">{num(data.measured.t_ch4_per_year, 2)}</span>
                <span className="pb-2 text-[15px] text-dim">t CH₄ / yr</span>
              </div>
              <p className="tnum mt-5 text-[14px] text-dim">
                {num(data.measured.t_co2e_per_year, 1)} t CO₂e · {num(data.measured.g_per_hour, 1)} g/h · {data.measured.plugged_with_readings} {t("common.wells")}
              </p>
            </>
          ) : (
            <>
              <div className="numeral mt-6 text-[clamp(72px,7vw,104px)] text-faint">0</div>
              <p className="mt-5 max-w-[30ch] text-[15px] text-dim">{t("impact.noMeasured")}</p>
            </>
          )}
        </section>

        <section className="lg:col-span-8">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div className="eyebrow">{t("impact.modelled")}</div>
            <p className="text-[14px] text-dim">{t("impact.potentialOf", { n: num(data.modelled.basis_wells) })}</p>
          </div>
          <div className="mt-6 grid border-t border-text/80 sm:grid-cols-2">
            {(["central", "low"] as const).map((k, i) => (
              <div key={k} className={i ? "border-t border-line py-7 sm:border-t-0 sm:border-l sm:pl-8" : "py-7 sm:pr-8"}>
                <div className="text-[10.5px] tracking-[0.2em] text-dim uppercase">{t(`impact.${k}`)}</div>
                <div className="mt-5 flex items-end gap-3">
                  <span className="numeral text-[clamp(56px,5.4vw,80px)]">{num(data.modelled[k].t_ch4_per_year, 1)}</span>
                  <span className="pb-1.5 text-[14px] text-dim">t CH₄ / yr</span>
                </div>
                <dl className="mt-6 text-[14px]">
                  <div className="flex justify-between border-b border-line py-2.5"><dt className="text-dim">CO₂e</dt><dd className="tnum">{num(data.modelled[k].t_co2e_per_year)} t</dd></div>
                  <div className="flex justify-between py-2.5"><dt className="text-dim">{t("impact.cars")}</dt><dd className="tnum">≈ {num(data.modelled[k].cars)}</dd></div>
                </dl>
              </div>
            ))}
          </div>
          <details className="group mt-2 border-t border-line pt-4 text-[14px] text-dim">
            <summary className="cursor-pointer list-none text-[11px] font-medium tracking-[0.2em] text-text uppercase">
              {t("impact.assumptions")} <span className="ml-1 inline-block transition-transform group-open:rotate-45">+</span>
            </summary>
            <ul className="mt-4 flex flex-col gap-2">
              {data.modelled.assumptions.map((a) => <li key={a}>{a}</li>)}
            </ul>
          </details>
        </section>
      </div>

      <div className="mt-24 grid gap-16 lg:grid-cols-12 lg:gap-6">
        <section className="overflow-x-auto lg:col-span-8">
          <table className="w-full min-w-[480px] border-t border-text/80 text-[15px]">
            <thead>
              <tr className="border-b border-line text-left text-[10.5px] tracking-[0.2em] text-dim uppercase">
                <th className="py-4 pr-4 font-medium">{t("impact.regions")}</th>
                <th className="px-4 py-4 text-right font-medium">{t("impact.wells")}</th>
                <th className="px-4 py-4 text-right font-medium">{t("impact.candidates")}</th>
                <th className="py-4 pl-4 text-right font-medium">{t("impact.sealed")}</th>
              </tr>
            </thead>
            <tbody className="tnum">
              {data.regions.map((r) => (
                <tr key={r.slug} className="border-b border-line">
                  <td className="py-4 pr-4 font-display text-[20px]">{r.name}</td>
                  <td className="px-4 py-4 text-right">{num(r.wells)}</td>
                  <td className="px-4 py-4 text-right text-amber">{num(r.candidates)}</td>
                  <td className="py-4 pl-4 text-right">{num(r.sealed)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="lg:col-span-4 lg:pl-10">
          <div className="eyebrow">{t("impact.export")}</div>
          {can(user, ...DECIDERS) ? (
            <div className="mt-6 flex flex-col gap-3">
              <a href="/api/export/inventory.csv" download className={buttonClass("primary", "lg", "justify-between")}>
                {t("impact.csv")}
                <Download />
              </a>
              <a href="/api/export/inventory.geojson" download="ch4nges-inventory.geojson" className={buttonClass("secondary", "lg", "justify-between")}>
                {t("impact.geojson")}
                <Download />
              </a>
            </div>
          ) : (
            <p className="mt-4 text-[14px] text-dim">{t("impact.exportRole")}</p>
          )}
        </section>
      </div>
    </div>
  );
}
