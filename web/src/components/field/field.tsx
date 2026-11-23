"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, Check, Crosshair, LocateFixed, MapPin, TriangleAlert } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { NumberField } from "@/components/ui/controls";
import { DemoTag } from "@/components/ui/demo-tag";
import { Empty, Panel, Skeleton } from "@/components/ui/panel";
import { Segmented } from "@/components/ui/segmented";
import { ScreeningBadge, StatusDot } from "@/components/ui/status";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { leakRate, screening } from "@/lib/flux";
import { distance, leak } from "@/lib/format";
import { t } from "@/lib/i18n";
import { FIELD, can, useSession } from "@/lib/session";
import type { WellSummary } from "@/lib/types";

type Pos = { lat: number; lng: number; acc: number };

export function FieldApp() {
  const params = useSearchParams();
  const router = useRouter();
  const [pos, setPos] = useState<Pos | null>(null);
  const [locating, setLocating] = useState(false);
  const selected = params.get("well");

  const list = useQuery({
    queryKey: ["worklist", pos?.lat.toFixed(3), pos?.lng.toFixed(3)],
    queryFn: () => api<{ data: WellSummary[] }>(`field/worklist${pos ? `?lat=${pos.lat}&lng=${pos.lng}` : ""}`).then((r) => r.data),
  });

  const locate = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setPos({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }); setLocating(false); },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  const pick = (code: string | null) => router.replace(code ? `/field?well=${code}` : "/field", { scroll: false });

  return (
    <div className="mx-auto grid max-w-[1240px] gap-6 px-4 py-6 sm:px-8 lg:grid-cols-[360px_1fr] lg:py-8">
      <div className={cn(selected && "hidden lg:block")}>
        <div className="flex items-end justify-between gap-3">
          <h1 className="font-display text-[40px]">{t("field.title")}</h1>
          <Button variant="ghost" size="sm" onClick={locate} disabled={locating}>
            <LocateFixed />
            {locating ? t("field.locating") : t("field.useLocation")}
          </Button>
        </div>
        <Panel className="mt-5 overflow-hidden">
          {list.isLoading && <div className="flex flex-col gap-2 p-3">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-14" />)}</div>}
          {list.data?.length === 0 && <Empty title={t("field.empty")} />}
          <ul className="max-h-[calc(100dvh-220px)] divide-y divide-line overflow-y-auto">
            {list.data?.map((w) => (
              <li key={w.code}>
                <button
                  type="button"
                  onClick={() => pick(w.code)}
                  aria-current={selected === w.code}
                  className={cn("flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-panel-hover", selected === w.code && "bg-panel-hover")}
                >
                  <StatusDot status={w.status} className="size-2.5" />
                  <span className="min-w-0 flex-1">
                    <span className="tnum block font-mono text-[14px] font-medium">{w.code}</span>
                    <span className="block truncate text-[13px] text-dim">{w.field ?? t(`origin.${w.origin}`)}</span>
                  </span>
                  <span className="text-right">
                    {w.distance_m !== undefined ? (
                      <span className="tnum block text-[14px] font-semibold">{distance(w.distance_m)}</span>
                    ) : (
                      <span className="tnum block text-[14px] font-semibold">{w.risk ?? "–"}</span>
                    )}
                    {w.is_demo && <span className="text-[11px] text-faint">{t("app.demoData")}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div>
        {selected ? <VisitForm code={selected} pos={pos} onPos={setPos} onBack={() => pick(null)} /> : (
          <Panel className="hidden h-full min-h-[420px] lg:block">
            <Empty icon={<MapPin />} title={t("field.pickWell")} className="h-full" />
          </Panel>
        )}
      </div>
    </div>
  );
}

function VisitForm({ code, pos, onPos, onBack }: { code: string; pos: Pos | null; onPos: (p: Pos) => void; onBack: () => void }) {
  const client = useQueryClient();
  const { data: user } = useSession();
  const well = useQuery({ queryKey: ["well", code], queryFn: () => api<{ data: WellSummary & { status: string } }>(`wells/${code}`).then((r) => r.data) });
  const [casing, setCasing] = useState<"yes" | "no">("yes");
  const [v, setV] = useState({ ch4: "", co2: "", h2s: "", voc: "", volume: "20", minutes: "10", start: "", end: "", ambient: "2" });
  const [notes, setNotes] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  useEffect(() => {
    setV({ ch4: "", co2: "", h2s: "", voc: "", volume: "20", minutes: "10", start: "", end: "", ambient: "2" });
    setNotes("");
    setPhoto(null);
    setCasing("yes");
  }, [code]);

  const n = (s: string) => (s === "" ? null : Number(s));
  const rate = useMemo(() => (v.start !== "" && v.end !== "" ? leakRate(Number(v.volume), Number(v.minutes), Number(v.start), Number(v.end)) : null), [v]);
  const screen = screening(rate, n(v.ch4), n(v.end), Number(v.ambient) || 2);
  const set = (k: keyof typeof v) => (val: string) => setV((s) => ({ ...s, [k]: val }));

  const capture = () =>
    navigator.geolocation?.getCurrentPosition((p) => onPos({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }), () => toast.error("GPS unavailable"), { enableHighAccuracy: true, timeout: 10_000 });

  const save = useMutation({
    mutationFn: () =>
      api<{ well: WellSummary }>(`wells/${code}/visits`, {
        body: {
          casing_found: casing === "yes",
          lat: pos?.lat, lng: pos?.lng, gps_accuracy_m: pos?.acc,
          ch4_pct: n(v.ch4), co2_pct: n(v.co2), h2s_ppm: n(v.h2s), voc_ppm: n(v.voc),
          chamber_volume_l: n(v.volume), chamber_minutes: n(v.minutes), start_ppm: n(v.start), end_ppm: n(v.end), ambient_ppm: n(v.ambient),
          notes: notes || null, photo,
        },
      }),
    onSuccess: (r) => {
      toast.success(r.well.status === "confirmed" && well.data?.status === "candidate" ? t("field.savedConfirmed") : t("field.saved"));
      client.invalidateQueries({ queryKey: ["well", code] });
      client.invalidateQueries({ queryKey: ["worklist"] });
      client.invalidateQueries({ queryKey: ["wells"] });
      onBack();
    },
    onError: () => toast.error(t("common.forbidden")),
  });

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    const img = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    setPhoto(c.toDataURL("image/jpeg", 0.82));
  };

  const canSave = can(user, ...FIELD);
  const h2sHigh = (n(v.h2s) ?? 0) > 10;

  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <button type="button" onClick={onBack} className="text-[14px] text-dim hover:text-text lg:hidden">← {t("field.worklist")}</button>
          <h2 className="tnum font-display text-[32px]">{code}</h2>
          <div className="mt-1 flex items-center gap-2 text-[14px] text-dim">
            {well.data?.field}
            {well.data?.is_demo && <DemoTag />}
          </div>
        </div>
      </div>

      <Panel className="p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[15px] font-semibold">{t("field.gps")}</span>
          <Button type="button" size="md" onClick={capture}>
            <Crosshair />
            {t("field.capture")}
          </Button>
        </div>
        {pos && <p className="tnum mt-2 font-mono text-[13px] text-dim">{pos.lat.toFixed(6)}, {pos.lng.toFixed(6)} · ±{Math.round(pos.acc)} m</p>}
        <div className="mt-4">
          <div className="mb-2 text-[15px] font-semibold">{t("field.casingQuestion")}</div>
          <Segmented label={t("field.casingQuestion")} value={casing} onChange={setCasing} options={[{ value: "yes", label: t("common.yes") }, { value: "no", label: t("common.no") }]} className="w-full [&_button]:h-10 [&_button]:text-[15px]" />
        </div>
      </Panel>

      {casing === "yes" && (
        <>
          <Panel className="p-4">
            <div className="mb-3 text-[15px] font-semibold">{t("field.gases")}</div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <NumberField id="ch4" label="CH₄" unit="%" value={v.ch4} onChange={set("ch4")} />
              <NumberField id="co2" label="CO₂" unit="%" value={v.co2} onChange={set("co2")} />
              <NumberField id="h2s" label="H₂S" unit="ppm" value={v.h2s} onChange={set("h2s")} />
              <NumberField id="voc" label="VOC" unit="ppm" value={v.voc} onChange={set("voc")} />
            </div>
            {h2sHigh && (
              <p role="alert" className="mt-3 flex items-center gap-2 rounded-lg bg-danger-soft px-3 py-2 text-[14px] font-medium text-danger">
                <TriangleAlert className="size-4" aria-hidden />
                {t("field.h2sWarning")}
              </p>
            )}
          </Panel>

          <Panel className="overflow-hidden">
            <div className="p-4">
              <div className="mb-3 flex items-baseline justify-between">
                <span className="text-[15px] font-semibold">{t("field.chamberTitle")}</span>
                <span className="font-mono text-[12px] text-faint">{t("field.formula")}</span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <NumberField id="vol" label={t("field.volume")} unit="L" value={v.volume} onChange={set("volume")} />
                <NumberField id="min" label={t("field.minutes")} unit="min" value={v.minutes} onChange={set("minutes")} />
                <NumberField id="amb" label={t("field.ambient")} unit="ppm" value={v.ambient} onChange={set("ambient")} />
                <NumberField id="start" label={t("field.startPpm")} unit="ppm" value={v.start} onChange={set("start")} />
                <NumberField id="end" label={t("field.endPpm")} unit="ppm" value={v.end} onChange={set("end")} />
              </div>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-line bg-bg-sunken px-4 py-4" aria-live="polite">
              <div>
                <div className="text-[13px] text-dim">{t("field.result")}</div>
                <div className="tnum font-display text-[36px] leading-none">
                  {rate === null ? "–" : leak(rate)} <span className="font-sans text-[15px] font-normal text-dim">g/h</span>
                </div>
              </div>
              <ScreeningBadge value={screen} className="h-8 px-3 text-[14px]" />
            </div>
          </Panel>
        </>
      )}

      <Panel className="p-4">
        <div className="flex items-center gap-3">
          <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-line px-4 text-[15px] hover:bg-panel-hover">
            <Camera className="size-4" aria-hidden />
            {photo ? <><Check className="size-4 text-ok" aria-hidden />{t("field.photo")}</> : t("field.addPhoto")}
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => onPhoto(e.target.files?.[0])} />
          </label>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photo && <img src={photo} alt="" className="size-11 rounded-lg object-cover" />}
        </div>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder={t("field.notes")}
          aria-label={t("field.notes")}
          className="mt-3 w-full resize-y rounded-lg border border-line bg-bg-sunken px-3 py-2.5 text-[15px] placeholder:text-faint focus:border-text/40 focus:bg-panel"
        />
      </Panel>

      <Button type="submit" variant="primary" size="lg" disabled={!canSave || save.isPending} className="w-full sm:w-auto sm:self-end">
        {t("field.submit")}
      </Button>
    </form>
  );
}
