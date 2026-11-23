"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { t } from "@/lib/i18n";
import { DECIDERS, can, useSession } from "@/lib/session";
import type { WellDetail, WellStatus } from "@/lib/types";

/** The next steps a regulator can take. The most likely one is the filled button. */
export function Decision({ well }: { well: WellDetail }) {
  const { data: user } = useSession();
  const client = useQueryClient();
  const move = useMutation({
    mutationFn: (status: WellStatus) => api<{ data: WellDetail }>(`wells/${well.code}/status`, { body: { status } }),
    onSuccess: ({ data }) => {
      client.setQueryData(["well", well.code], data);
      client.invalidateQueries({ queryKey: ["wells"] });
      client.invalidateQueries({ queryKey: ["impact"] });
      toast.success(t("well.changed", { status: t(`status.${data.status}`).toLowerCase() }));
    },
    onError: () => toast.error(t("common.forbidden")),
  });
  if (!can(user, ...DECIDERS) || well.next_statuses.length === 0) return null;
  const order: WellStatus[] = ["confirmed", "monitored", "plugged", "verified", "candidate", "dismissed"];
  const next = [...well.next_statuses].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  return (
    <div className="flex flex-wrap gap-2">
      {next.map((s, i) => (
        <Button key={s} variant={i === 0 ? "primary" : s === "dismissed" ? "danger" : "secondary"} disabled={move.isPending} onClick={() => move.mutate(s)}>
          {t("well.moveTo", { status: t(`status.${s}`).toLowerCase() })}
        </Button>
      ))}
    </div>
  );
}
