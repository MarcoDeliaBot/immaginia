"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IMPOSTAZIONI ACCOUNT (Marco 19/7): nuova voce della sidebar dashboard.
// Profilo MODIFICABILE (nome+cognome, "per cosa usi Immaginia" stile Canva,
// FOTO AVATAR con resize client 256px → dataURL nel DB), Abbonamento (il
// Billing tolto dalla sidebar vive qui), Lingua e Logout.
// Dopo il salvataggio: PATCH /api/users/me + update() della sessione →
// nome e avatar si aggiornano subito anche nella navbar, senza re-login.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { toast } from "sonner";
import {
  Camera,
  CreditCard,
  Crown,
  Globe,
  Loader2,
  LogOut,
  UserCog,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useI18n, LANGUAGES, TranslationKey } from "@/lib/i18n";
import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";
import { useBilling } from "@/features/subscriptions/api/use-billing";
import { useCheckout } from "@/features/subscriptions/api/use-checkout";

// "Per cosa usi Immaginia?" — le 6 opzioni stile Canva (screenshot Marco)
const USAGE_OPTIONS: { value: string; labelKey: TranslationKey }[] = [
  { value: "small-business", labelKey: "account.usage.small" },
  { value: "student", labelKey: "account.usage.student" },
  { value: "teacher", labelKey: "account.usage.teacher" },
  { value: "big-company", labelKey: "account.usage.big" },
  { value: "nonprofit", labelKey: "account.usage.nonprofit" },
  { value: "personal", labelKey: "account.usage.personal" },
];

// resize client-side: l'avatar entra nel DB come dataURL piccolo (~20-40KB)
const resizeAvatar = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const S = 256;
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2;
      const sy = (img.height - side) / 2;
      const cv = document.createElement("canvas");
      cv.width = S;
      cv.height = S;
      const ctx = cv.getContext("2d");
      if (!ctx) return reject(new Error("no ctx"));
      ctx.drawImage(img, sx, sy, side, side, 0, 0, S, S); // crop quadrato centrale
      URL.revokeObjectURL(url);
      resolve(cv.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("bad image"));
    };
    img.src = url;
  });

const AccountPage = () => {
  const { t, lang, setLang } = useI18n();
  const session = useSession();
  const { shouldBlock, isLoading } = usePaywall();
  const billing = useBilling();
  const checkout = useCheckout();

  const email = session.data?.user?.email ?? "";
  const isPro = !shouldBlock && !isLoading;

  // ── stato del form profilo ──
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [usage, setUsage] = useState("");
  const [avatar, setAvatar] = useState<string>(""); // dataURL o URL esistente
  const [avatarChanged, setAvatarChanged] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // prefill dal server (name/image/usage veri dal DB, non dal token)
  useEffect(() => {
    (async () => {
      try {
        const r = await fetch("/api/users/me");
        if (r.ok) {
          const { data } = await r.json();
          const full = (data?.name ?? "").trim();
          const sp = full.indexOf(" ");
          setFirstName(sp === -1 ? full : full.slice(0, sp));
          setLastName(sp === -1 ? "" : full.slice(sp + 1));
          setUsage(data?.usage ?? "");
          setAvatar(data?.image ?? "");
        }
      } catch {}
      setLoaded(true);
    })();
  }, []);

  const onPickAvatar = async (f: File | undefined) => {
    if (!f) return;
    try {
      const dataUrl = await resizeAvatar(f);
      setAvatar(dataUrl);
      setAvatarChanged(true);
    } catch {
      toast.error(t("feedback.error"));
    }
  };

  const saveProfile = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const name = `${firstName.trim()} ${lastName.trim()}`.trim();
      const body: Record<string, string> = { usage };
      if (name) body.name = name;
      if (avatarChanged) body.image = avatar;
      const r = await fetch("/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!r.ok) throw new Error("save failed");
      // rinfresca la sessione → navbar aggiornata senza re-login
      try {
        await session.update();
      } catch {}
      setAvatarChanged(false);
      toast.success(t("account.saved"));
    } catch {
      toast.error(t("feedback.error"));
    } finally {
      setSaving(false);
    }
  };

  const initial = (firstName || email || "?").charAt(0).toUpperCase();

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="flex items-center gap-3">
        <UserCog className="size-7 text-primary" />
        <h1 className="text-[26px] font-bold text-slate-900">{t("dash.account")}</h1>
      </header>

      {/* ── Profilo (Marco 19/7: nome+cognome, uso, avatar) ── */}
      <section className="rounded-2xl border bg-white p-6">
        <h2 className="mb-4 text-[18px] font-semibold text-slate-800">
          {t("account.profile")}
        </h2>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          {/* avatar cliccabile */}
          <button
            type="button"
            data-testid="avatar-button"
            onClick={() => fileRef.current?.click()}
            title={t("account.changePhoto")}
            className="group relative shrink-0 self-center sm:self-start"
          >
            <span className="flex size-24 items-center justify-center overflow-hidden rounded-full bg-blue-500 text-[34px] font-semibold text-white">
              {avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatar} alt="" className="size-full object-cover" />
              ) : (
                initial
              )}
            </span>
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 opacity-0 transition group-hover:opacity-100">
              <Camera className="size-7 text-white" />
            </span>
            <input
              ref={fileRef}
              data-testid="avatar-input"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => void onPickAvatar(e.target.files?.[0])}
            />
          </button>

          {/* campi */}
          <div className="min-w-0 flex-1 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[13.5px] font-medium text-slate-600">
                  {t("account.firstName")}
                </label>
                <input
                  data-testid="profile-first"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  maxLength={60}
                  className="w-full rounded-xl border px-3 h-11 text-[15px] outline-none focus:border-primary/50"
                />
              </div>
              <div>
                <label className="mb-1 block text-[13.5px] font-medium text-slate-600">
                  {t("account.lastName")}
                </label>
                <input
                  data-testid="profile-last"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  maxLength={60}
                  className="w-full rounded-xl border px-3 h-11 text-[15px] outline-none focus:border-primary/50"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[13.5px] font-medium text-slate-600">
                {t("account.usageTitle")}
              </label>
              <select
                data-testid="profile-usage"
                value={usage}
                onChange={(e) => setUsage(e.target.value)}
                className="w-full rounded-xl border bg-white px-3 h-11 text-[15px] outline-none focus:border-primary/50"
              >
                <option value="">{t("account.usage.none")}</option>
                {USAGE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {t(o.labelKey)}
                  </option>
                ))}
              </select>
            </div>

            <p className="truncate text-[14px] text-muted-foreground">{email}</p>

            <div className="flex justify-end">
              <button
                type="button"
                data-testid="profile-save"
                disabled={saving || !loaded}
                onClick={() => void saveProfile()}
                className="flex items-center gap-2 rounded-xl bg-primary px-4 h-11 text-[15px] font-semibold text-white disabled:opacity-50"
              >
                {saving && <Loader2 className="size-4 animate-spin" />}
                {t("account.save")}
              </button>
            </div>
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
