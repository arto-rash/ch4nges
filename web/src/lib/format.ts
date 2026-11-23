const nf = (d = 0) => new Intl.NumberFormat("en-GB", { maximumFractionDigits: d, minimumFractionDigits: d });

export const num = (v: number | null | undefined, d = 0) => (v === null || v === undefined || Number.isNaN(v) ? "–" : nf(d).format(v));

/** Leak rates span four orders of magnitude, so precision follows the size. */
export const leak = (v: number | null | undefined) => {
  if (v === null || v === undefined) return "–";
  if (v === 0) return "0";
  if (v < 0.1) return nf(3).format(v);
  if (v < 10) return nf(2).format(v);
  return nf(1).format(v);
};

export const pct = (v: number | null | undefined, d = 0) => (v === null || v === undefined ? "–" : `${nf(d).format(v * 100)} %`);

export const distance = (m: number | null | undefined) => {
  if (m === null || m === undefined) return "–";
  return m < 1000 ? `${nf(0).format(m)} m` : `${nf(m < 10000 ? 1 : 0).format(m / 1000)} km`;
};

export const coord = (lat: number, lng: number) => `${Math.abs(lat).toFixed(5)}° ${lat >= 0 ? "N" : "S"}, ${Math.abs(lng).toFixed(5)}° ${lng >= 0 ? "E" : "W"}`;

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
export const ago = (iso: string | null | undefined) => {
  if (!iso) return "–";
  const s = (new Date(iso).getTime() - Date.now()) / 1000;
  const a = Math.abs(s);
  if (a < 60) return "just now";
  if (a < 3600) return rtf.format(Math.round(s / 60), "minute");
  if (a < 86400) return rtf.format(Math.round(s / 3600), "hour");
  if (a < 86400 * 30) return rtf.format(Math.round(s / 86400), "day");
  return date(iso);
};

export const date = (iso: string | null | undefined) =>
  iso ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso)) : "–";

export const dateTime = (iso: string | null | undefined) =>
  iso ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)) : "–";
