"use client";

import { extent, max } from "d3-array";
import { scaleLinear, scaleTime } from "d3-scale";
import { area, curveMonotoneX, line } from "d3-shape";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";

export interface Point {
  t: Date;
  v: number | null;
}

/**
 * A single time series drawn in SVG: line, faint area, an optional threshold
 * and event markers along the bottom. Hover shows the nearest value.
 */
export function SeriesChart({
  data,
  color = "var(--text)",
  threshold,
  thresholdLabel,
  markers = [],
  unit,
  format = (v) => v.toFixed(2),
  height = 180,
  className,
  yMax,
}: {
  data: Point[];
  color?: string;
  threshold?: number;
  thresholdLabel?: string;
  markers?: { t: Date; color: string; label: string }[];
  unit?: string;
  format?: (v: number) => string;
  height?: number;
  className?: string;
  yMax?: number;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  // Draw at the real width so axis text stays the same size in wide and narrow panels.
  const [W, setW] = useState(720);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = height;
  const m = { t: 10, r: 12, b: 22, l: 40 };

  const { x, y, path, fill, ticks, xticks } = useMemo(() => {
    const pts = data.filter((d) => d.v !== null) as { t: Date; v: number }[];
    const [t0, t1] = extent(data, (d) => d.t) as [Date, Date];
    const top = yMax ?? Math.max(max(pts, (d) => d.v) ?? 1, threshold ? threshold * 1.15 : 0) * 1.08;
    const x = scaleTime().domain([t0 ?? new Date(), t1 ?? new Date()]).range([m.l, W - m.r]);
    const y = scaleLinear().domain([0, top || 1]).nice(4).range([H - m.b, m.t]);
    const path = line<{ t: Date; v: number }>().x((d) => x(d.t)).y((d) => y(d.v)).curve(curveMonotoneX)(pts) ?? "";
    const fill = area<{ t: Date; v: number }>().x((d) => x(d.t)).y0(H - m.b).y1((d) => y(d.v)).curve(curveMonotoneX)(pts) ?? "";
    return { x, y, path, fill, ticks: y.ticks(H < 160 ? 3 : 4), xticks: x.ticks(Math.max(2, Math.floor(W / 110))) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, threshold, H, yMax, W]);

  const onMove = (e: React.PointerEvent) => {
    const svg = ref.current;
    if (!svg || data.length === 0) return;
    const r = svg.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const t = x.invert(px).getTime();
    let best = 0;
    for (let i = 1; i < data.length; i++) if (Math.abs(data[i].t.getTime() - t) < Math.abs(data[best].t.getTime() - t)) best = i;
    setHover(best);
  };

  const h = hover !== null ? data[hover] : null;
  const fmtTick = (d: Date) => {
    const span = (x.domain()[1].getTime() - x.domain()[0].getTime()) / 3.6e6;
    return span > 48 ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div ref={box} className={cn("relative", className)}>
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="block w-full touch-none select-none" onPointerMove={onMove} onPointerLeave={() => setHover(null)} role="img">
        {ticks.map((v) => (
          <g key={v}>
            <line x1={m.l} x2={W - m.r} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeWidth={1} />
            <text x={m.l - 8} y={y(v)} dy="0.32em" textAnchor="end" className="fill-faint text-[10.5px] tabular-nums">
              {v}
            </text>
          </g>
        ))}
        {xticks.map((d) => (
          <text key={d.getTime()} x={x(d)} y={H - 6} textAnchor="middle" className="fill-faint text-[10.5px]">
            {fmtTick(d)}
          </text>
        ))}
        <path d={fill} fill={color} opacity={0.08} />
        <path d={path} fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round" />
        {threshold !== undefined && (
          <g>
            <line x1={m.l} x2={W - m.r} y1={y(threshold)} y2={y(threshold)} stroke="var(--danger)" strokeWidth={1} strokeDasharray="4 4" />
            {thresholdLabel && (
              <text x={W - m.r} y={y(threshold) - 5} textAnchor="end" className="fill-danger text-[10.5px] font-medium">
                {thresholdLabel}
              </text>
            )}
          </g>
        )}
        {markers.map((mk, i) => (
          <g key={i}>
            <line x1={x(mk.t)} x2={x(mk.t)} y1={m.t} y2={H - m.b} stroke={mk.color} strokeWidth={1} opacity={0.35} />
            <circle cx={x(mk.t)} cy={H - m.b} r={3.5} fill={mk.color}>
              <title>{mk.label}</title>
            </circle>
          </g>
        ))}
        {h && h.v !== null && (
          <g>
            <line x1={x(h.t)} x2={x(h.t)} y1={m.t} y2={H - m.b} stroke="var(--line-strong)" />
            <circle cx={x(h.t)} cy={y(h.v)} r={3.5} fill={color} stroke="var(--bg)" strokeWidth={1.5} />
          </g>
        )}
      </svg>
      {h && h.v !== null && (
        <div
          className="pointer-events-none absolute top-0 rounded-md border border-line-strong bg-panel px-2 py-1 text-[12px] shadow-md"
          style={{ left: `${(x(h.t) / W) * 100}%`, transform: `translateX(${x(h.t) > W * 0.7 ? "-105%" : "8px"})` }}
        >
          <span className="tnum font-semibold">{format(h.v)}</span>
          {unit && <span className="text-dim"> {unit}</span>}
          <div className="text-[11px] text-faint">{h.t.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</div>
        </div>
      )}
    </div>
  );
}

export function Sparkline({ values, color = "var(--text)", className }: { values: number[]; color?: string; className?: string }) {
  const W = 120;
  const H = 32;
  if (values.length < 2) return <svg viewBox={`0 0 ${W} ${H}`} className={className} />;
  const x = scaleLinear().domain([0, values.length - 1]).range([1, W - 1]);
  const y = scaleLinear().domain([0, Math.max(...values) * 1.1 || 1]).range([H - 2, 2]);
  const d = line<number>().x((_, i) => x(i)).y((v) => y(v)).curve(curveMonotoneX)(values) ?? "";
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} preserveAspectRatio="none" aria-hidden>
      <path d={d} fill="none" stroke={color} strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
