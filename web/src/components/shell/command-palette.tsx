"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
import { Command } from "cmdk";
import { MapPin, Moon, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { StatusDot } from "@/components/ui/status";
import { api } from "@/lib/api";
import { t } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import type { Region, User, WellSummary } from "@/lib/types";
import { NAV } from "./nav";

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void; user?: User }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [theme, setTheme] = useTheme();
  useEffect(() => {
    const id = setTimeout(() => setDebounced(query.trim()), 160);
    return () => clearTimeout(id);
  }, [query]);
  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const wells = useQuery({
    queryKey: ["search", debounced],
    queryFn: () => api<{ data: WellSummary[] }>(`wells/search?q=${encodeURIComponent(debounced)}`).then((r) => r.data),
    enabled: open && debounced.length >= 2,
  });
  const regions = useQuery({ queryKey: ["regions"], queryFn: () => api<{ data: Region[] }>("regions").then((r) => r.data), enabled: open });

  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=open]:animate-[rise_.2s_ease-out]" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-[12vh] left-1/2 z-50 w-[min(640px,calc(100vw-24px))] -translate-x-1/2 overflow-hidden rounded-xl border border-line-strong bg-panel shadow-2xl shadow-black/30"
        >
          <Dialog.Title className="sr-only">{t("nav.search")}</Dialog.Title>
          <Command shouldFilter={false} label={t("nav.search")} className="flex flex-col">
            <div className="flex items-center gap-2.5 border-b border-line px-4">
              <Search className="size-4 text-faint" aria-hidden />
              <Command.Input value={query} onValueChange={setQuery} placeholder={t("command.placeholder")} className="h-12 flex-1 bg-transparent text-[14px] outline-none placeholder:text-faint" />
            </div>
            <Command.List className="max-h-[min(60vh,440px)] overflow-y-auto p-2 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-faint [&_[cmdk-group-heading]]:uppercase">
              {debounced.length >= 2 && wells.data?.length === 0 && <Command.Empty className="px-3 py-6 text-center text-[13px] text-dim">{t("command.empty")}</Command.Empty>}
              {!!wells.data?.length && (
                <Command.Group heading={t("command.wells")}>
                  {wells.data.map((w) => (
                    <Item key={w.code} value={`well-${w.code}`} onSelect={() => go(`/wells/${w.code}`)}>
                      <StatusDot status={w.status} />
                      <span className="tnum font-mono text-[12.5px]">{w.code}</span>
                      <span className="truncate text-dim">{[w.field, w.operator].filter(Boolean).join(" · ")}</span>
                      <span className="ml-auto text-[12px] text-faint">{t(`status.${w.status}`)}</span>
                    </Item>
                  ))}
                </Command.Group>
              )}
              {debounced.length < 2 && (
                <>
                  <Command.Group heading={t("command.pages")}>
                    {NAV.map(({ href, label, icon: Icon }) => (
                      <Item key={href} value={href} onSelect={() => go(href)}>
                        <Icon className="size-4 text-dim" aria-hidden />
                        {t(label)}
                      </Item>
                    ))}
                  </Command.Group>
                  {!!regions.data?.length && (
                    <Command.Group heading={t("command.regions")}>
                      {regions.data.map((r) => (
                        <Item key={r.slug} value={`region-${r.slug}`} onSelect={() => go(`/map?region=${r.slug}`)}>
                          <MapPin className="size-4 text-dim" aria-hidden />
                          {r.name}
                          <span className="text-dim">{r.country}</span>
                          <span className="ml-auto text-[12px] text-faint">{r.is_demo ? t("app.demoData") : t("app.realData")}</span>
                        </Item>
                      ))}
                    </Command.Group>
                  )}
                  <Command.Group heading={t("command.actions")}>
                    <Item value="theme" onSelect={() => { setTheme(theme === "dark" ? "light" : "dark"); onOpenChange(false); }}>
                      <Moon className="size-4 text-dim" aria-hidden />
                      {t("command.toggleTheme")}
                    </Item>
                  </Command.Group>
                </>
              )}
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Item({ children, value, onSelect }: { children: React.ReactNode; value: string; onSelect: () => void }) {
  return (
    <Command.Item value={value} onSelect={onSelect} className="flex h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-[13px] data-[selected=true]:bg-panel-hover">
      {children}
    </Command.Item>
  );
}
