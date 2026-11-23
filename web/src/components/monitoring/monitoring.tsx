"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BatteryLow, BatteryMedium, Check, Radio } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { SeriesChart } from "@/components/charts/series-chart";
import { Button } from "@/components/ui/button";
import { SimTag } from "@/components/ui/demo-tag";
import { Empty, Panel, PanelHeader, Skeleton, Stat } from "@/components/ui/panel";
import { Segmented } from "@/components/ui/segmented";
import { SeverityBadge, StatusDot, severityColor } from "@/components/ui/status";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { ago, dateTime, leak, num } from "@/lib/format";
import { t } from "@/lib/i18n";
import { can, FIELD, useSession } from "@/lib/session";
import type { Alert, DeviceRow, Reading } from "@/lib/types";

const RANGES = { "24h": 24, "7d": 168, "14d": 336 } as const;
type Range = keyof typeof RANGES;

export function Monitoring() {
  const params = useSearchParams();
  const router = useRouter();
  const devices = useQuery({ queryKey: ["devices"], queryFn: () => api<{ data: DeviceRow[] }>("devices").then((r) => r.data), refetchInterval: 5000 });
  const serial = params.get("device") ?? devices.data?.[0]?.serial ?? null;
  const device = devices.data?.find((d) => d.serial === serial);

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-6 sm:px-8 lg:py-8">
      <div className="flex items-center gap-3">
        <h1 className="font-display text-[40px]">{t("monitoring.title")}</h1>
        {devices.data?.some((d) => d.is_demo) && <SimTag />}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {devices.isLoading && [0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-[104px] rounded-xl" />)}
            {devices.data?.map((d) => (
              <DeviceCard key={d.serial} d={d} active={d.serial === serial} onClick={() => router.replace(`/monitoring?device=${d.serial}`, { scroll: false })} />
            ))}
          </div>
          {device && <DeviceDetail d={device} />}
        </div>
        <AlertsInbox />
      </div>
    </div>
  );
}

const isLive = (iso: string | null) => !!iso && Date.now() - new Date(iso).getTime() < 3 * 60_000;

function DeviceCard({ d, active, onClick }: { d: DeviceRow; active: boolean; onClick: () => void }) {
  const lr = d.last_reading;
  const high = (lr?.leak_rate_gph ?? 0) > 5;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn("rounded-xl border bg-panel p-3.5 text-left transition-colors hover:bg-panel-hover", active ? "border-text/50" : "border-line")}
    >
      <div className="flex items-center gap-2">
        <span className={cn("size-2 rounded-full", isLive(d.last_seen_at) ? "live-dot bg-ok text-ok" : "bg-faint")} aria-hidden />
        <span className="tnum font-mono text-[13px] font-medium">{d.serial}</span>
        {d.open_alerts > 0 && <span className="tnum ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1.5 text-[11px] font-semibold text-white">{d.open_alerts}</span>}
      </div>
      <div className="mt-2.5 flex items-baseline gap-1">
        <span className={cn("tnum font-display text-[26px] leading-none", high && "text-danger")}>{leak(lr?.leak_rate_gph)}</span>
        <span className="text-[12px] text-dim">g/h</span>
      </div>
      <div className="mt-1.5 flex items-center justify-between text-[12px] text-dim">
        <span className="flex items-center gap-1.5 truncate">
          {d.well ? <><StatusDot status={d.well.status} />{d.well.code}</> : d.scenario ? t(`monitoring.scenario.${d.scenario}` as never) : null}
        </span>
        <span className="flex items-center gap-1">
          {(d.battery_pct ?? 100) < 20 ? <BatteryLow className="size-3.5 text-danger" aria-hidden /> : <BatteryMedium className="size-3.5" aria-hidden />}
          <span className="tnum">{d.battery_pct ?? "–"}%</span>
        </span>
      </div>
    </button>
  );
}

function DeviceDetail({ d }: { d: DeviceRow }) {
  const [range, setRange] = useState<Range>("7d");
  const { data } = useQuery({
    queryKey: ["readings", d.serial, RANGES[range]],
    queryFn: () => api<{ data: Reading[]; alerts: Alert[] }>(`devices/${d.serial}/readings?hours=${RANGES[range]}`),
    refetchInterval: 5000,
  });
  const rows = data?.data ?? [];
  const markers = (data?.alerts ?? []).map((a) => ({ t: new Date(a.triggered_at), color: severityColor(a.severity), label: `${dateTime(a.triggered_at)} · ${a.message}` }));
  const series = (k: keyof Reading) => rows.map((r) => ({ t: new Date(r.t), v: r[k] as number | null }));
  const last = rows.at(-1);
  const plugged = d.well?.status === "plugged" || d.well?.status === "verified" || d.scenario === "post_plug";

  return (
    <Panel>
      <PanelHeader
        title={
          <span className="flex items-center gap-2">
            <Radio className="size-4 text-monitored" aria-hidden />
            <span className="tnum font-mono">{d.serial}</span>
            {d.well ? (
              <Link href={`/wells/${d.well.code}`} className="font-normal text-dim hover:text-text">
                · {d.well.code} {d.well.region_name ? `· ${d.well.region_name}` : ""}
              </Link>
            ) : d.scenario ? (
              <span className="font-normal text-dim">· {t(`monitoring.scenario.${d.scenario}` as never)}</span>
            ) : null}
          </span>
        }
        aside={<Segmented size="sm" label="Range" value={range} onChange={setRange} options={(Object.keys(RANGES) as Range[]).map((r) => ({ value: r, label: t(`monitoring.range.${r}`) }))} />}
      />
      <div className="grid grid-cols-2 gap-4 px-4 pt-4 sm:grid-cols-4">
        <Stat label={t("monitoring.chartLeak")} value={leak(last?.leak_rate_gph)} unit="g/h" tone={(last?.leak_rate_gph ?? 0) > 5 ? "var(--danger)" : undefined} />
        <Stat label="CH₄" value={num(last?.ch4_pct, 3)} unit="%" />
        <Stat label="H₂S" value={num(last?.h2s_ppm, 1)} unit="ppm" tone={(last?.h2s_ppm ?? 0) > 10 ? "var(--danger)" : undefined} />
        <Stat label={t("monitoring.pressure")} value={num(last?.pressure_hpa, 1)} unit="hPa" />
      </div>
      <div className="px-2 pt-3">
        {rows.length > 1 ? (
          <SeriesChart data={series("leak_rate_gph")} color="var(--st-monitored)" threshold={plugged ? 0.1 : 5} thresholdLabel={plugged ? "0.1 g/h" : "5 g/h"} unit="g/h" markers={markers} height={210} />
        ) : (
          <Skeleton className="m-2 h-48" />
        )}
      </div>
      <div className="grid gap-px border-t border-line bg-line sm:grid-cols-2">
        <MiniChart title="H₂S" unit="ppm" data={series("h2s_ppm")} threshold={10} color="var(--st-confirmed)" />
        <MiniChart title={t("monitoring.battery")} unit="%" data={series("battery_pct")} threshold={20} color="var(--text-dim)" yMax={100} />
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-1 border-t border-line px-4 py-3 text-[13px] text-dim">
        <span>{t("monitoring.link")}: <span className="text-text uppercase">{d.link}</span></span>
        <span>{t("monitoring.firmware")}: <span className="tnum text-text">{d.firmware}</span></span>
        <span>{t("monitoring.lastSeen", { t: ago(d.last_seen_at) })}</span>
      </div>
    </Panel>
  );
}

function MiniChart({ title, unit, data, threshold, color, yMax }: { title: string; unit: string; data: { t: Date; v: number | null }[]; threshold: number; color: string; yMax?: number }) {
  return (
    <div className="bg-panel px-2 pt-3 pb-1">
      <div className="px-2 text-[13px] font-semibold">{title}</div>
      {data.length > 1 && <SeriesChart data={data} color={color} threshold={threshold} unit={unit} height={130} yMax={yMax} format={(v) => v.toFixed(1)} />}
    </div>
  );
}

function AlertsInbox() {
  const client = useQueryClient();
  const { data: user } = useSession();
  const { data, isLoading } = useQuery({ queryKey: ["alerts", "open"], queryFn: () => api<{ data: Alert[]; open: number }>("alerts"), refetchInterval: 5000 });
  const ack = useMutation({
    mutationFn: (id: number) => api(`alerts/${id}/ack`, { method: "POST" }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["alerts"] });
      client.invalidateQueries({ queryKey: ["devices"] });
    },
  });
  return (
    <Panel className="h-fit lg:sticky lg:top-6">
      <PanelHeader title={t("monitoring.alertsOpen")} aside={<span className="tnum text-[13px] text-faint">{data?.open ?? ""}</span>} />
      {isLoading && <div className="p-3"><Skeleton className="h-20" /></div>}
      {data?.data.length === 0 && <Empty icon={<Check />} title={t("monitoring.noAlerts")} />}
      <ul className="divide-y divide-line">
        {data?.data.map((a) => (
          <li key={a.id} className="px-4 py-3">
            <div className="flex items-center gap-2">
              <SeverityBadge value={a.severity} />
              <span className="text-[12px] text-faint">{ago(a.triggered_at)}</span>
            </div>
            <p className="mt-1.5 text-[14px] leading-snug">{a.message}</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[13px] text-dim">
                {a.well && <Link href={`/wells/${a.well.code}`} className="tnum font-mono hover:text-text">{a.well.code} · </Link>}
                {a.device && <span className="tnum font-mono">{a.device}</span>}
              </span>
              {can(user, ...FIELD) && (
                <Button size="sm" variant="ghost" onClick={() => ack.mutate(a.id)} disabled={ack.isPending}>
                  {t("monitoring.acknowledge")}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
