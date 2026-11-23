"use client";

import { create } from "zustand";
import type { Basemap } from "@/components/map/style";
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
  statuses: WellStatus[];
  minRisk: number;
  selected: string | null;
  set: (patch: Partial<Omit<ExploreState, "set" | "toggleStatus">>) => void;
  toggleStatus: (s: WellStatus) => void;
}

/** Explore screen state, kept across navigation so going back to the map restores the view. */
export const useExplore = create<ExploreState>((set) => ({
  region: WORLD,
  basemap: "map",
  overlay: false,
  opacity: 0.8,
  registry: true,
  statuses: DEFAULT_STATUSES,
  minRisk: 0,
  selected: null,
  set: (patch) => set(patch),
  toggleStatus: (s) => set((st) => ({ statuses: st.statuses.includes(s) ? st.statuses.filter((x) => x !== s) : [...st.statuses, s] })),
}));
