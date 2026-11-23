"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { Wordmark } from "@/components/shell/brand";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { num } from "@/lib/format";
import { t } from "@/lib/i18n";
import type { Role, User } from "@/lib/types";

type Account = { email: string; name: string; role: Role };
type Headline = { sheets: number; symbols: number; matched: number; registry_wells: number; candidates: number };

/**
 * Michon's 1898 Baku film fills the screen; the sign-in list sits in a night
 * column on the right. Always dark: it is the title card of the product.
 */
export function SignIn() {
  const router = useRouter();
  const client = useQueryClient();
  const accounts = useQuery({ queryKey: ["demo-accounts"], queryFn: () => api<{ data: Account[] }>("auth/demo").then((r) => r.data), retry: 0 });
  const headline = useQuery({ queryKey: ["headline"], queryFn: () => api<Headline>("headline"), retry: 0 });
  const login = useMutation({
    mutationFn: (email: string) => api<{ user: User }>("auth/demo", { body: { email } }),
    onSuccess: ({ user }) => {
      client.setQueryData(["me"], user);
      const next = new URLSearchParams(window.location.search).get("next");
      router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : user.role === "field" ? "/field" : "/home");
    },
    onError: () => toast.error(t("signIn.failed")),
  });
  const h = headline.data;

  return (
    <div data-theme="dark" className="relative grid min-h-dvh bg-[#0b0b0c] text-white lg:h-dvh lg:grid-cols-[1fr_440px] lg:overflow-hidden">
      <div className="relative flex min-h-[64vh] flex-col justify-between gap-20 overflow-hidden px-[clamp(20px,4.4vw,64px)] pt-8 pb-10 lg:min-h-0 lg:pt-10 lg:pb-[clamp(32px,6vh,64px)]">
        <Film />
        <Wordmark className="relative w-[128px]" />
        <div className="relative [text-shadow:0_1px_14px_rgba(0,0,0,0.28)]">
          <div className="flex items-center gap-4">
            <i className="block h-px w-10 bg-[#e8a23a]" />
            <span className="eyebrow !text-white">{t("home.heroKicker")}</span>
          </div>
          <h1 className="mt-6 font-display text-[clamp(40px,min(5.4vw,9vh),84px)] font-light text-balance">{t("home.heroTitle")}</h1>
          <p className="mt-3 font-display text-[clamp(19px,2.6vh,28px)] text-white">{t("home.heroSub")}</p>
          {/* Always laid out, so the headline never jumps when the numbers arrive; they fade in. */}
          <dl className="mt-[clamp(28px,6vh,56px)] flex flex-wrap gap-x-[clamp(28px,4vw,56px)] gap-y-6 border-t border-white/15 pt-6">
            <Stat value={h ? num(h.candidates) : null} label={t("home.offRecord")} accent />
            <Stat value={h ? num(h.symbols) : null} label={t("home.symbolsRead")} />
            <Stat value={h ? num(h.registry_wells) : null} label={t("home.registered")} />
          </dl>
        </div>
      </div>

      <aside className="relative flex flex-col border-white/12 bg-[#0e0f10] px-[clamp(20px,4.4vw,48px)] py-10 lg:border-l lg:py-[clamp(32px,6vh,64px)]">
        <div className="eyebrow !text-white/50">{t("signIn.kicker")}</div>
        <h2 className="mt-4 font-display text-[34px]">{t("signIn.title")}</h2>
        <ul className="mt-8 border-t border-white/15">
          {accounts.isLoading && [0, 1, 2, 3].map((i) => <li key={i} className="h-[76px] animate-pulse border-b border-white/10 bg-white/[0.02]" />)}
          {accounts.isError && <li className="border-b border-white/10 py-6 text-[15px] text-white/60">{t("signIn.unavailable")}</li>}
          {accounts.data?.map((a) => {
            const pending = login.isPending && login.variables === a.email;
            return (
              <li key={a.email}>
                <button
                  type="button"
                  disabled={login.isPending}
                  onClick={() => login.mutate(a.email)}
                  className="group flex h-[76px] w-full items-center gap-4 border-b border-white/12 text-left transition-colors disabled:opacity-60"
                >
                  <span className="flex-1">
                    <span className="block font-display text-[22px] transition-colors group-hover:text-[#e8a23a]">{t(`roles.${a.role}`)}</span>
                    <span className="mt-0.5 block text-[13px] text-white/50">{a.name}</span>
                  </span>
                  <ArrowRight className={cn("size-[18px] shrink-0 text-white/40 transition-[transform,color] duration-300 group-hover:translate-x-1 group-hover:text-white", pending && "animate-pulse text-white")} strokeWidth={1.5} aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-auto pt-10 text-[12px] leading-relaxed text-white/40">{t("home.footerTeam")}</p>
      </aside>
    </div>
  );
}

function Film() {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => (still.matches ? v.pause() : v.play().catch(() => null));
    apply();
    still.addEventListener("change", apply);
    return () => still.removeEventListener("change", apply);
  }, []);
  return (
    <div className="absolute inset-0" aria-hidden>
      <video ref={video} className="size-full object-cover object-[50%_40%]" autoPlay muted loop playsInline preload="metadata" poster="/media/hero-1897-poster.jpg">
        <source src="/media/hero-1897.webm" type="video/webm" />
        <source src="/media/hero-1897.mp4" type="video/mp4" />
      </video>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,8,9,.55)_0%,rgba(8,8,9,0)_22%,rgba(8,8,9,.1)_45%,rgba(8,8,9,.9)_100%)]" />
    </div>
  );
}

function Stat({ value, label, accent }: { value: string | null; label: string; accent?: boolean }) {
  return (
    <div className="flex items-end gap-3">
      <dd className={cn("numeral min-w-[3ch] text-[clamp(34px,5vh,52px)] transition-opacity duration-500", accent && "text-[#e8a23a]", value === null && "opacity-0")}>{value ?? "000"}</dd>
      <dt className="max-w-[12ch] pb-0.5 text-[10.5px] leading-snug tracking-[0.2em] text-white uppercase">{label}</dt>
    </div>
  );
}
