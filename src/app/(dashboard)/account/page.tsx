"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IMPOSTAZIONI ACCOUNT (Marco 19/7): nuova voce della sidebar dashboard.
// Profilo (nome/email), Abbonamento (il Billing tolto dalla sidebar vive
// qui: "Gestisci abbonamento" se Pro, "Passa a Pro" se free), Lingua e
// Logout. Sta dentro il layout (dashboard) → eredita la sidebar stretta.
// ─────────────────────────────────────────────────────────────────────────────

import { useSession, signOut } from "next-auth/react";
import { CreditCard, Crown, Globe, Loader2, LogOut, UserCog } from "lucide-react";

import { cn } from "@/lib/utils";
import { useI18n, LANGUAGES } from "@/lib/i18n";
import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";
import { useBilling } from "@/features/subscriptions/api/use-billing";
import { useCheckout } from "@/features/subscriptions/api/use-checkout";

const AccountPage = () => {
  const { t, lang, setLang } = useI18n();
  const session = useSession();
  const { shouldBlock, isLoading } = usePaywall();
  const billing = useBilling();
  const checkout = useCheckout();

  const name = session.data?.user?.name ?? "";
  const email = session.data?.user?.email ?? "";
  const image = session.data?.user?.image ?? "";
  const isPro = !shouldBlock && !isLoading;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="flex items-center gap-3">
        <UserCog className="size-7 text-primary" />
        <h1 className="text-[26px] font-bold text-slate-900">{t("dash.account")}</h1>
      </header>

      {/* ── Profilo ── */}
      <section className="rounded-2xl border bg-white p-6">
        <h2 className="mb-4 text-[18px] font-semibold text-slate-800">
          {t("account.profile")}
        </h2>
        <div className="flex items-center gap-4">
          <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-500 text-[24px] font-semibold text-white">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt="" className="size-full object-cover" />
            ) : (
              (name || email || "?").charAt(0).toUpperCase()
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-[18px] font-semibold text-slate-900">
              {name || "—"}
            </p>
            <p className="truncate text-[15px] text-muted-foreground">{email}</p>
          </div>
        </div>
      </section>

      {/* ── Abbonamento (ex "Billing" della sidebar) ── */}
      <section className="rounded-2xl border bg-white p-6">
        <h2 className="mb-4 flex items-center gap-2 text-[18px] font-semibold text-slate-800">
          <Crown className={cn("size-5", isPro ? "text-yellow-500 fill-yellow-500" : "text-slate-400")} />
          {t("account.subscription")}
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[17px] font-semibold text-slate-900">
              {isPro ? t("account.planPro") : t("account.planFree")}
            </p>
            <p className="text-[14px] leading-snug text-muted-foreground">
              {isPro ? t("account.proDesc") : t("account.freeDesc")}
            </p>
          </div>
          {isPro ? (
            <button
              type="button"
              data-testid="account-billing"
              disabled={billing.isPending}
              onClick={() => billing.mutate()}
              className="flex items-center gap-2 rounded-xl border px-4 h-11 text-[15px] font-medium hover:border-primary/50 disabled:opacity-50"
            >
              {billing.isPending ? <Loader2 className="size-4 animate-spin" /> : <CreditCard className="size-4" />}
              {t("account.manageBilling")}
            </button>
          ) : (
            <button
              type="button"
              data-testid="account-upgrade"
              disabled={checkout.isPending}
              onClick={() => checkout.mutate()}
              className="flex items-center gap-2 rounded-xl bg-primary px-4 h-11 text-[15px] font-semibold text-white disabled:opacity-50"
            >
              {checkout.isPending ? <Loader2 className="size-4 animate-spin" /> : <Crown className="size-4" />}
              {t("dash.upgrade")}
            </button>
          )}
        </div>
      </section>

      {/* ── Lingua ── */}
      <section className="rounded-2xl border bg-white p-6">
        <h2 className="mb-4 flex items-center gap-2 text-[18px] font-semibold text-slate-800">
          <Globe className="size-5 text-primary" />
          {t("account.language")}
        </h2>
        <div
          data-testid="account-langs"
          className="grid grid-cols-2 gap-2 sm:grid-cols-3"
        >
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              data-testid={`account-lang-${l.code}`}
              onClick={() => setLang(l.code)}
              className={cn(
                "flex items-center gap-2.5 rounded-xl border px-3 h-11 text-[14px] text-left transition",
                lang === l.code
                  ? "border-primary bg-primary/5 font-medium text-primary"
                  : "hover:bg-slate-50",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.flagSrc} alt="" className="h-4 w-6 shrink-0 rounded-sm object-cover" />
              <span className="truncate">{l.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* ── Logout ── */}
      <section>
        <button
          type="button"
          data-testid="account-logout"
          onClick={() => signOut()}
          className="flex items-center gap-2 rounded-xl border px-4 h-11 text-[15px] font-medium text-red-600 hover:border-red-300 hover:bg-red-50"
        >
          <LogOut className="size-4" />
          {t("dash.logout")}
        </button>
      </section>
    </div>
  );
};

export default AccountPage;
