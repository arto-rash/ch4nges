/**
 * Same maths as the API (App\Support\Flux), so the form can show the result
 * while you type. The server recalculates from the raw readings on save.
 *   Q = V · ρ · ΔC / Δt      ρ = 0.657 g/L methane
 */
export const DENSITY = 0.657;

export function leakRate(volumeL: number, minutes: number, startPpm: number, endPpm: number): number | null {
  if (!volumeL || !minutes || minutes <= 0 || Number.isNaN(startPpm) || Number.isNaN(endPpm)) return null;
  const dcdt = ((endPpm - startPpm) * 1e-6) / (minutes / 60);
  return Math.max(0, Math.round(volumeL * DENSITY * dcdt * 1000) / 1000);
}

export function screening(leak: number | null, capPct: number | null, endPpm: number | null, ambientPpm = 2): "non_detect" | "detect" | "detect_high" | null {
  if (leak === null && capPct === null && endPpm === null) return null;
  if ((leak ?? 0) >= 5 || (capPct ?? 0) >= 0.5) return "detect_high";
  if ((leak ?? 0) <= 0.005 && (endPpm ?? 0) - ambientPpm < 10 && (capPct ?? 0) <= 0) return "non_detect";
  return "detect";
}
