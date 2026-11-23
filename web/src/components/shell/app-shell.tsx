"use client";

import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut, Menu, Moon, Search, Sun, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useTheme } from "@/lib/theme";
import type { Alert } from "@/lib/types";
import { Wordmark } from "./brand";
import { CommandPalette } from "./command-palette";
import { NAV } from "./nav";

/**
 * Thin top navigation over every screen. On Home it starts transparent over
 * the film and turns solid once the page scrolls; elsewhere it is solid.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { data: user } = useSession();
  const alerts = useQuery({ queryKey: ["alerts", "open"], queryFn: () => api<{ data: Alert[]; open: number }>("alerts"), refetchInterval: 20_000 });
  const open = alerts.data?.open ?? 0;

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

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-panel focus:px-3 focus:py-2">
        Skip to content
      </a>
      <Suspense fallback={<TopBar pathname="" open={open} onSearch={() => setPaletteOpen(true)} />}>
        <WithPath>{(p) => <TopBar pathname={p} open={open} onSearch={() => setPaletteOpen(true)} />}</WithPath>
      </Suspense>
      <main id="main" className="relative min-h-0 flex-1 overflow-y-auto">
        {children}
      </main>
      <Suspense fallback={<TabBar pathname="" open={open} />}>
        <WithPath>{(p) => <TabBar pathname={p} open={open} />}</WithPath>
      </Suspense>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} user={user} />
    </div>
  );
}

/** The current path is runtime data, so it is read inside a Suspense boundary. */
function WithPath({ children }: { children: (pathname: string) => React.ReactNode }) {
  return <>{children(usePathname())}</>;
}

const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`) || (href === "/map" && pathname.startsWith("/wells"));

function TopBar({ pathname, open, onSearch }: { pathname: string; open: number; onSearch: () => void }) {
  const overHero = pathname === "/home";
  const [scrolled, setScrolled] = useState(false);
  const [sheet, setSheet] = useState(false);
  useEffect(() => {
    const main = document.getElementById("main");
    if (!main) return;
    const onScroll = () => setScrolled(main.scrollTop > 40);
    onScroll();
    main.addEventListener("scroll", onScroll, { passive: true });
    return () => main.removeEventListener("scroll", onScroll);
  }, [pathname]);
  useEffect(() => setSheet(false), [pathname]);
  const clear = overHero && !scrolled;

  return (
    <header
      className={cn(
        "no-print z-40 transition-[background,border-color] duration-500",
        overHero ? "absolute inset-x-0 top-0" : "relative",
        clear ? "border-b border-white/15 bg-transparent text-white" : "border-b border-line bg-bg/95 text-text backdrop-blur-md",
      )}
    >
      <div className="wrap flex h-[72px] items-center gap-8">
        <Link href="/home" aria-label="CH4NGES home" className="shrink-0">
          <Wordmark className="w-[112px]" />
        </Link>
        <nav aria-label="Main" className="mx-auto hidden items-center gap-9 lg:flex">
          {NAV.filter((n) => n.href !== "/home").map(({ href, label }) => {
            const on = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "relative py-2 text-[11px] font-medium tracking-[0.22em] uppercase transition-colors",
                  on ? "opacity-100" : "opacity-70 hover:opacity-100",
                  "after:absolute after:inset-x-0 after:-bottom-px after:h-px after:origin-left after:bg-current after:transition-transform after:duration-300",
                  on ? "after:scale-x-100" : "after:scale-x-0 hover:after:scale-x-100",
                )}
              >
                {t(label)}
                {href === "/monitoring" && open > 0 && <span className="absolute -top-0.5 -right-3 size-1.5 rounded-full bg-danger" aria-label={`${open} ${t("monitoring.alertsOpen")}`} />}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <button type="button" onClick={onSearch} aria-label={t("nav.search")} className="grid size-10 place-items-center opacity-75 transition-opacity hover:opacity-100">
            <Search className="size-[18px]" />
          </button>
          <ThemeButton />
          <UserMenu />
          <button type="button" onClick={() => setSheet(true)} aria-label={t("nav.menu")} className="grid size-10 place-items-center lg:hidden">
            <Menu className="size-5" />
          </button>
        </div>
      </div>
      {sheet &&
        // Portalled to <body>: the header's backdrop blur would otherwise trap a fixed overlay inside the 72 px bar.
        createPortal(
        <div className="fixed inset-0 z-50 flex flex-col bg-bg text-text lg:hidden">
          <div className="wrap flex h-[72px] items-center justify-between border-b border-line">
            <Wordmark className="w-[112px]" />
            <button type="button" onClick={() => setSheet(false)} aria-label={t("common.close")} className="grid size-10 place-items-center">
              <X className="size-5" />
            </button>
          </div>
          <nav aria-label="Main" className="wrap flex flex-col py-6">
            {NAV.map(({ href, label }) => (
              <Link key={href} href={href} className="border-b border-line py-5 font-display text-[32px]">
                {t(label)}
              </Link>
            ))}
          </nav>
        </div>,
        document.body,
      )}
    </header>
  );
}

function TabBar({ pathname, open }: { pathname: string; open: number }) {
  return (
    <nav aria-label="Main" className="no-print grid h-16 shrink-0 grid-cols-5 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] lg:hidden">
      {NAV.filter((n) => n.tab).map(({ href, label, icon: Icon }) => {
        const on = isActive(pathname, href);
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined} className={cn("relative flex flex-col items-center justify-center gap-1.5 text-[9.5px] font-medium tracking-[0.16em] uppercase", on ? "text-text" : "text-faint")}>
            <Icon className="size-[19px]" strokeWidth={1.5} aria-hidden />
            {t(label)}
            {href === "/monitoring" && open > 0 && <span className="absolute top-3 left-[calc(50%+7px)] size-1.5 rounded-full bg-danger" aria-hidden />}
          </Link>
        );
      })}
    </nav>
  );
}

function ThemeButton() {
  const [theme, setTheme] = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={t(theme === "dark" ? "nav.themeLight" : "nav.themeDark")}
      title={t(theme === "dark" ? "nav.themeLight" : "nav.themeDark")}
      className="grid size-10 place-items-center opacity-75 transition-opacity hover:opacity-100"
    >
      {theme === "dark" ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
    </button>
  );
}

function UserMenu() {
  const { data: user } = useSession();
  const router = useRouter();
  const client = useQueryClient();
  const [theme, setTheme] = useTheme();
  const signOut = async () => {
    await api("auth/logout", { method: "POST" }).catch(() => null);
    client.clear();
    router.replace("/sign-in");
  };
  const initials = user?.name.split(" ").map((p) => p[0]).join("").slice(0, 2) ?? "··";
  return (
    <Dropdown.Root>
      <Dropdown.Trigger asChild>
        <button type="button" aria-label={user?.name ?? "Account"} className="grid size-9 place-items-center rounded-full border border-current/40 text-[10.5px] font-medium tracking-[0.06em] opacity-85 hover:opacity-100">
          {initials}
        </button>
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content align="end" sideOffset={10} className="z-50 min-w-60 border border-line-strong bg-panel p-1 text-text shadow-2xl shadow-black/30">
          <div className="border-b border-line px-3 pt-2.5 pb-3">
            <div className="text-[15px]">{user?.name}</div>
            <div className="eyebrow mt-1">{user ? t(`roles.${user.role}`) : ""}</div>
          </div>
          <Dropdown.Item onSelect={() => setTheme(theme === "dark" ? "light" : "dark")} className="flex h-10 cursor-pointer items-center gap-3 px-3 text-[14px] outline-none data-[highlighted]:bg-panel-hover">
            {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            {t(theme === "dark" ? "nav.themeLight" : "nav.themeDark")}
          </Dropdown.Item>
          <Dropdown.Item onSelect={signOut} className="flex h-10 cursor-pointer items-center gap-3 px-3 text-[14px] outline-none data-[highlighted]:bg-panel-hover">
            <LogOut className="size-4" />
            {t("nav.signOut")}
          </Dropdown.Item>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}
