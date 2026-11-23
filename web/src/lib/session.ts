"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import type { Role, User } from "./types";

export function useSession() {
  return useQuery({ queryKey: ["me"], queryFn: () => api<{ user: User }>("auth/me").then((r) => r.user), staleTime: 5 * 60_000 });
}

export function can(user: User | undefined, ...roles: Role[]) {
  return !!user && roles.includes(user.role);
}

export const DECIDERS: Role[] = ["regulator", "admin"];
export const FIELD: Role[] = ["field", "regulator", "admin"];
