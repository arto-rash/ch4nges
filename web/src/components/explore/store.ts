"use client";

import { create } from "zustand";
import type { Basemap } from "@/components/map/style";
import { WORLD_STATUSES, type WorldStatus } from "@/components/map/world-wells";
import type { WellStatus } from "@/lib/types";

/** The default view: the whole world, no region selected. */
export const WORLD = "world";

export const DEFAULT_STATUSES: WellStatus[] = ["candidate", "confirmed", "monitored", "plugged", "verified"];

interface ExploreState {
  region: string;
  basemap: Basemap;
  overlay: boolean;
  opacity: number;
  registry: boolean;
  fields: boolean;
  flares: boolean;
  world: WorldStatus[];
  statuses: WellStatus[];
  minRisk: number;
  selected: string | null;
  set: (patch: Partial<Omit<ExploreState, "set" | "toggleStatus" | "toggleWorld">>) => void;
  toggleStatus: (s: WellStatus) => void;
  toggleWorld: (s: WorldStatus) => void;
}

/** Explore screen state, kept across navigation so going back to the map restores the view. */
export const useExplore = create<ExploreState>((set) => ({
  region: WORLD,
  basemap: "map",
  overlay: false,
  opacity: 0.8,
  registry: true,
  fields: true,
  flares: false,
  world: [...WORLD_STATUSES],
  statuses: DEFAULT_STATUSES,
  minRisk: 0,
  selected: null,
  set: (patch) => set(patch),
  toggleStatus: (s) => set((st) => ({ statuses: st.statuses.includes(s) ? st.statuses.filter((x) => x !== s) : [...st.statuses, s] })),
  toggleWorld: (s) => set((st) => ({ world: st.world.includes(s) ? st.world.filter((x) => x !== s) : [...st.world, s] })),
}));
