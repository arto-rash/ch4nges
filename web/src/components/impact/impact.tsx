"use client";

import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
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

  if (isLoading || !data) return <div className="mx-auto max-w-[1240px] px-8 py-8"><Skeleton className="h-12 w-56" /><Skeleton className="mt-8 h-72" /></div>;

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
    <div className="mx-auto max-w-[1240px] px-4 py-6 sm:px-8 lg:py-8">
      <h1 className="font-display text-[40px]">{t("impact.title")}</h1>

      <Panel className="mt-6 p-5">
        <h2 className="text-[15px] font-semibold">{t("impact.funnel")}</h2>
        <ol className="mt-5 flex flex-col gap-3">
          {steps.map((st) => (
            <li key={st.label} className="grid grid-cols-[150px_1fr_80px] items-center gap-4 text-[14px]">
              <span className="text-dim">{st.label}</span>
              <span className="h-2.5 overflow-hidden rounded-full bg-line">
                <span className="block h-full rounded-full" style={{ width: `${Math.max(1.5, Math.sqrt(st.value / maxV) * 100)}%`, background: st.color }} />
              </span>
              <span className="tnum text-right font-semibold">{num(st.value)}</span>
            </li>
          ))}
        </ol>
      </Panel>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel className="p-5">
          <h2 className="text-[15px] font-semibold">{t("impact.measured")}</h2>
          {data.measured.plugged_with_readings > 0 ? (
            <>
              <div className="mt-5 flex items-baseline gap-2">
                <span className="tnum font-display text-[52px] leading-none">{num(data.measured.t_ch4_per_year, 2)}</span>
                <span className="text-[15px] text-dim">t CH₄ / yr</span>
              </div>
              <p className="tnum mt-3 text-[14px] text-dim">
                {num(data.measured.t_co2e_per_year, 1)} t CO₂e · {num(data.measured.g_per_hour, 1)} g/h · {data.measured.plugged_with_readings} {t("common.wells")}
              </p>
            </>
          ) : (
            <>
              <div className="tnum mt-5 font-display text-[52px] leading-none text-faint">0</div>
              <p className="mt-3 text-[14px] text-dim">{t("impact.noMeasured")}</p>
            </>
          )}
        </Panel>
        <Panel className="p-5">
          <h2 className="text-[15px] font-semibold">{t("impact.modelled")}</h2>
          <p className="mt-1 text-[13px] text-dim">{t("impact.potentialOf", { n: num(data.modelled.basis_wells) })}</p>
          <div className="mt-5 grid grid-cols-2 gap-6">
            {(["central", "low"] as const).map((k) => (
              <div key={k}>
                <div className="text-[13px] text-dim">{t(`impact.${k}`)}</div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="tnum font-display text-[40px] leading-none">{num(data.modelled[k].t_ch4_per_year, 1)}</span>
                  <span className="text-[14px] text-dim">t CH₄ / yr</span>
                </div>
                <p className="tnum mt-2 text-[14px] text-dim">
                  {num(data.modelled[k].t_co2e_per_year)} t CO₂e · ≈ {num(data.modelled[k].cars)} cars
                </p>
              </div>
            ))}
          </div>
          <details className="mt-5 text-[13px] text-dim">
            <summary className="cursor-pointer text-text">{t("impact.assumptions")}</summary>
            <ul className="mt-2 flex list-disc flex-col gap-1 pl-4">
              {data.modelled.assumptions.map((a) => <li key={a}>{a}</li>)}
            </ul>
          </details>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_380px]">
        <Panel className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-[14px]">
            <thead>
              <tr className="border-b border-line text-left text-[12.5px] text-dim">
                <th className="px-4 py-3 font-medium">{t("impact.regions")}</th>
                <th className="px-4 py-3 text-right font-medium">{t("impact.wells")}</th>
                <th className="px-4 py-3 text-right font-medium">{t("impact.candidates")}</th>
                <th className="px-4 py-3 text-right font-medium">{t("impact.sealed")}</th>
              </tr>
            </thead>
            <tbody className="tnum">
              {data.regions.map((r) => (
                <tr key={r.slug} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">
                    <span className="font-semibold">{r.name}</span>
                  </td>
                  <td className="px-4 py-3 text-right">{num(r.wells)}</td>
                  <td className="px-4 py-3 text-right text-candidate">{num(r.candidates)}</td>
                  <td className="px-4 py-3 text-right">{num(r.sealed)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <Panel className="p-5">
          <h2 className="text-[15px] font-semibold">{t("impact.export")}</h2>
          {can(user, ...DECIDERS) ? (
            <div className="mt-4 flex flex-col gap-2">
              <a href="/api/export/inventory.csv" download className={buttonClass("primary", "md", "justify-start")}>
                <Download />
                {t("impact.csv")}
              </a>
              <a href="/api/export/inventory.geojson" download="ch4nges-inventory.geojson" className={buttonClass("secondary", "md", "justify-start")}>
                <Download />
                {t("impact.geojson")}
              </a>
            </div>
          ) : (
            <p className="mt-2 text-[14px] text-dim">{t("impact.exportRole")}</p>
          )}
        </Panel>
      </div>
    </div>
  );
}
