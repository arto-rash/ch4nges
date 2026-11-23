"use client";

/* eslint-disable @next/next/no-img-element */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, ClipboardCheck, Eye, Gavel, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Wordmark } from "@/components/shell/brand";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { Skeleton } from "@/components/ui/panel";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { num } from "@/lib/format";
import { t } from "@/lib/i18n";
import type { Role, User } from "@/lib/types";

const ICONS: Record<Role, typeof Eye> = { regulator: Gavel, field: ClipboardCheck, admin: ShieldCheck, viewer: Eye };

type Account = { email: string; name: string; role: Role };
type Headline = { sheets: number; symbols: number; registry_wells: number; candidates: number };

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
      router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : user.role === "field" ? "/field" : "/map");
    },
    onError: () => toast.error(t("signIn.failed")),
  });

  return (
    // On desktop the whole screen fits one viewport: the photo gives up height first,
    // and the type scales with the window height so the numbers never fall off the bottom.
    <div className="grid min-h-dvh lg:h-dvh lg:grid-cols-[1.25fr_1fr] lg:overflow-hidden">
      {/* Always dark: a pump jack at dusk, graded to the team photo's tones. */}
      <div className="flex flex-col bg-[#0b0c0e] text-[#ece6db] lg:min-h-0">
        <div className="relative min-h-[40vh] flex-1 overflow-hidden lg:min-h-0">
          <img
            src="/brand/dusk.jpg"
            srcSet="/brand/dusk-1200.jpg 1200w, /brand/dusk.jpg 2400w"
            sizes="(min-width: 1024px) 56vw, 100vw"
            alt=""
            className="absolute inset-0 size-full object-cover object-[60%_58%]"
          />
          <Wordmark className="relative m-6 w-[min(380px,70%)] text-[#ece6db] sm:m-10 lg:m-[clamp(24px,5vh,48px)] lg:w-[min(380px,70%,36vh)]" />
        </div>
        <div className="hidden shrink-0 px-12 pt-[clamp(20px,4vh,36px)] pb-[clamp(20px,5vh,48px)] lg:block">
          <p className="font-display text-[clamp(22px,3.6vh,34px)]">
            {t("app.tagline").split(/(?<=\.)\s+/).map((line) => (
              <span key={line} className="block">{line}</span>
            ))}
          </p>
          {headline.data && (
            <dl className="mt-[clamp(16px,3.5vh,36px)] flex gap-12">
              <HeadStat value={num(headline.data.symbols)} label={t("signIn.statSymbols")} />
              <HeadStat value={num(headline.data.registry_wells)} label={t("signIn.statRegistry")} />
              <HeadStat value={num(headline.data.candidates)} label={t("signIn.statCandidates")} accent />
            </dl>
          )}
        </div>
      </div>

      <div className="relative flex flex-col px-6 py-8 sm:px-12 lg:overflow-y-auto">
        <ThemeToggle className="self-end" />
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-10">
          <h1 className="font-display text-[40px]">{t("signIn.title")}</h1>
          <ul className="mt-8 flex flex-col gap-2">
            {accounts.isLoading && [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
            {accounts.isError && <li className="rounded-xl border border-line p-4 text-[14px] text-dim">{t("signIn.unavailable")}</li>}
            {accounts.data?.map((a) => {
              const Icon = ICONS[a.role];
              return (
                <li key={a.email}>
                  <button
                    type="button"
                    disabled={login.isPending}
                    onClick={() => login.mutate(a.email)}
                    className="group flex h-16 w-full items-center gap-4 rounded-xl border border-line bg-panel px-4 text-left transition-colors hover:border-line-strong hover:bg-panel-hover disabled:opacity-60"
                  >
                    <Icon className="size-5 shrink-0 text-dim group-hover:text-text" aria-hidden />
                    <span className="flex-1 text-[16px] font-semibold">{t(`roles.${a.role}`)}</span>
                    <span className="hidden text-[13px] text-faint sm:block">{a.name}</span>
                    <ArrowRight className={cn("size-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-text", login.isPending && login.variables === a.email && "animate-pulse")} aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

function HeadStat({ value, label, accent }: { value: string; label: string; accent?: boolean }) {
  return (
    <div>
      <dd className={cn("tnum font-display text-[clamp(22px,3.2vh,30px)] leading-none", accent && "text-[#e8a44a]")}>{value}</dd>
      <dt className="mt-2 text-[13px] text-[#ece6db]/65">{label}</dt>
    </div>
  );
}
