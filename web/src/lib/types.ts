export type Role = "viewer" | "field" | "regulator" | "admin";
export type WellStatus = "candidate" | "confirmed" | "monitored" | "plugged" | "verified" | "dismissed" | "registered";
export type Origin = "map" | "registry" | "field";
export type Screening = "non_detect" | "detect" | "detect_high";
export type Severity = "critical" | "warning" | "info";
export type AlertRule = "cap_methane" | "h2s" | "spike" | "post_plug" | "battery";

export const STATUSES: WellStatus[] = ["candidate", "confirmed", "monitored", "plugged", "verified", "dismissed", "registered"];
export const PIPELINE: WellStatus[] = ["candidate", "confirmed", "monitored", "plugged", "verified"];

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  organisation: string | null;
  is_demo: boolean;
}

export interface Region {
  slug: string;
  name: string;
  country: string;
  kind: "validation" | "pilot";
  bounds: [number, number, number, number];
  summary: string | null;
  is_demo: boolean;
}

export interface SheetMetrics {
  sheet: string;
  candidates: number;
  detections: number;
  matched_to_registry: number;
  match_rate: number;
  random_point_match_rate: number;
  unmatched: number;
}

export interface Sheet {
  slug: string;
  name: string;
  year: number;
  scale: number;
  bounds: [number, number, number, number];
  image: string;
  width: number;
  height: number;
  source_url: string;
  licence: string;
  metrics: SheetMetrics | null;
  region?: string;
}

export interface WellSummary {
  code: string;
  name: string;
  status: WellStatus;
  origin: Origin;
  lat: number;
  lng: number;
  risk: number | null;
  operator: string | null;
  field: string | null;
  registry_api: string | null;
  is_demo: boolean;
  distance_m?: number;
}

export interface RiskFactor {
  key: string;
  label: string;
  value: string;
  points: number;
}

export interface Visit {
  id: number;
  visited_at: string;
  by: string | null;
  casing_found: boolean | null;
  readings: { ch4_pct: number | null; ch4_ppm: number | null; co2_pct: number | null; h2s_ppm: number | null; voc_ppm: number | null };
  chamber: { volume_l: number | null; minutes: number | null; start_ppm: number | null; end_ppm: number | null; ambient_ppm: number | null };
  leak_rate_gph: number | null;
  screening: Screening | null;
  gps_accuracy_m: number | null;
  notes: string | null;
  photo: string | null;
  is_demo: boolean;
}

export interface Device {
  serial: string;
  scenario: string | null;
  status: string;
  link: string;
  battery_pct: number | null;
  firmware: string | null;
  installed_at: string | null;
  last_seen_at: string | null;
  is_demo: boolean;
}

export interface Alert {
  id: number;
  rule: AlertRule;
  severity: Severity;
  message: string;
  value: number | null;
  threshold: number | null;
  triggered_at: string;
  acknowledged_at: string | null;
  well: { code: string; name: string; status: WellStatus } | null;
  device: string | null;
  scenario: string | null;
  is_demo: boolean;
}

export interface WellDetail extends WellSummary {
  region: { slug: string; name: string; country: string } | null;
  registry: { api: string; status: string | null; type: string | null } | null;
  detection: { sheet: Sheet | null; row: number; col: number; confidence: number | null; nearest_registry_m: number | null } | null;
  on_historical_map: boolean;
  risk_factors: RiskFactor[] | null;
  nearest_building_m: number | null;
  nearest_water_m: number | null;
  screening: Screening | null;
  latest_leak_gph: number | null;
  next_statuses: WellStatus[];
  visits: Visit[];
  device: Device | null;
  alerts: Alert[];
  pluggings: { plugged_at: string; operator: string | null; leak_before_gph: number | null; leak_after_gph: number | null; verified_at: string | null; notes: string | null }[];
}

export interface Reading {
  t: string;
  ch4_ppm: number | null;
  ch4_pct: number | null;
  co2_pct: number | null;
  h2s_ppm: number | null;
  voc_index: number | null;
  leak_rate_gph: number | null;
  battery_pct: number | null;
  temperature_c: number | null;
  pressure_hpa: number | null;
}

export interface DeviceRow extends Device {
  well: (WellSummary & { region_name: string | null }) | null;
  last_reading: Reading | null;
  open_alerts: number;
}
