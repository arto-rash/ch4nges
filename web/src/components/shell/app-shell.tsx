"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Kbd } from "@/components/ui/panel";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import type { Alert } from "@/lib/types";
import { Wordmark } from "./brand";
import { CommandPalette } from "./command-palette";
import { NAV } from "./nav";
import { ThemeToggle } from "./theme-toggle";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { data: user } = useSession();
  const alerts = useQuery({ queryKey: ["alerts", "open"], queryFn: () => api<{ data: Alert[]; open: number }>("alerts"), refetchInterval: 20_000 });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const open = alerts.data?.open ?? 0;

  return (
    <div className="flex h-dvh overflow-hidden">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-panel focus:px-3 focus:py-2">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="no-print hidden w-[228px] shrink-0 flex-col border-r border-line bg-bg-elev lg:flex">
        <Link href="/map" className="flex h-14 items-center px-5" aria-label="CH4NGES home">
          <Wordmark className="w-[132px] text-text" />
        </Link>
        <div className="px-3">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex h-8 w-full items-center gap-2 rounded-lg border border-line bg-bg-sunken px-2.5 text-[13px] text-faint transition-colors hover:border-line-strong hover:text-dim"
          >
            <Search className="size-3.5" aria-hidden />
            <span className="flex-1 text-left">{t("nav.searchShort")}</span>
            <Kbd>⌘K</Kbd>
          </button>
        </div>
        <Suspense fallback={<SideNav pathname="" open={open} />}>
          <WithPath>{(p) => <SideNav pathname={p} open={open} />}</WithPath>
        </Suspense>
        <div className="mt-auto border-t border-line p-3">
          <UserCard />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="no-print flex h-12 shrink-0 items-center justify-between border-b border-line bg-bg-elev px-4 lg:hidden">
          <Link href="/map" aria-label="CH4NGES home" className="flex items-center gap-2">
            <Wordmark className="w-[108px] text-text" />
          </Link>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => setPaletteOpen(true)} aria-label={t("nav.search")} className="grid size-9 place-items-center rounded-lg text-dim hover:bg-panel-hover hover:text-text">
              <Search className="size-4" />
            </button>
            <ThemeToggle className="size-9" />
          </div>
        </header>

        <main id="main" className="relative min-h-0 flex-1 overflow-y-auto">
          {children}
        </main>

        {/* Mobile tab bar */}
        <Suspense fallback={<TabNav pathname="" open={open} />}>
          <WithPath>{(p) => <TabNav pathname={p} open={open} />}</WithPath>
        </Suspense>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} user={user} />
    </div>
  );
}

/** The current path is runtime data, so it is read inside a Suspense boundary. */
function WithPath({ children }: { children: (pathname: string) => React.ReactNode }) {
  return <>{children(usePathname())}</>;
}

const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`) || (href === "/map" && pathname.startsWith("/wells"));

function SideNav({ pathname, open }: { pathname: string; open: number }) {
  return (
    <nav aria-label="Main" className="mt-4 flex flex-col gap-0.5 px-3">
      {NAV.map(({ href, label, icon: Icon }) => {
        const on = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? "page" : undefined}
            className={cn("flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[14px] font-medium transition-colors", on ? "bg-panel-hover text-text" : "text-dim hover:bg-panel-hover/60 hover:text-text")}
          >
            <Icon className="size-4" aria-hidden />
            <span className="flex-1">{t(label)}</span>
            {href === "/monitoring" && open > 0 && (
              <span className="tnum grid h-[18px] min-w-[18px] place-items-center rounded-full bg-danger px-1 text-[10.5px] font-semibold text-white" aria-label={`${open} ${t("monitoring.alertsOpen")}`}>
                {open}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function TabNav({ pathname, open }: { pathname: string; open: number }) {
  return (
    <nav aria-label="Main" className="no-print grid h-16 shrink-0 grid-cols-5 border-t border-line bg-bg-elev pb-[env(safe-area-inset-bottom)] lg:hidden">
      {NAV.map(({ href, label, icon: Icon }) => {
        const on = isActive(pathname, href);
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined} className={cn("relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium", on ? "text-text" : "text-faint")}>
            <Icon className="size-5" aria-hidden />
            {t(label)}
            {href === "/monitoring" && open > 0 && <span className="absolute top-2.5 left-[calc(50%+6px)] size-2 rounded-full bg-danger" aria-hidden />}
          </Link>
        );
      })}
    </nav>
  );
}

function UserCard() {
  const { data: user } = useSession();
  const router = useRouter();
  const client = useQueryClient();
  const signOut = async () => {
    await api("auth/logout", { method: "POST" }).catch(() => null);
    client.clear();
    router.replace("/sign-in");
  };
  return (
    <div className="flex items-center gap-2">
      <div className="grid size-8 shrink-0 place-items-center rounded-full border border-line bg-bg-sunken text-[11px] font-semibold text-dim" aria-hidden>
        {user?.name.split(" ").map((p) => p[0]).join("").slice(0, 2) ?? "··"}
      </div>
      <div className="min-w-0 flex-1 leading-tight">
        <div className="truncate text-[12.5px] font-medium">{user?.name ?? " "}</div>
        <div className="truncate text-[11.5px] text-faint">{user ? t(`roles.${user.role}`) : " "}</div>
      </div>
      <ThemeToggle />
      <button type="button" onClick={signOut} aria-label={t("nav.signOut")} className="grid size-8 place-items-center rounded-lg text-dim hover:bg-panel-hover hover:text-text">
        <LogOut className="size-4" />
      </button>
    </div>
  );
}
