"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IMPOSTAZIONI ACCOUNT (Marco 19/7): nuova voce della sidebar dashboard.
// Profilo MODIFICABILE (nome+cognome, "per cosa usi Immaginia" stile Canva,
// FOTO AVATAR con resize client 256px → dataURL nel DB), Abbonamento (il
// Billing tolto dalla sidebar vive qui), Lingua e Logout.
// Dopo il salvataggio: PATCH /api/users/me + update() della sessione →
// nome e avatar si aggiornano subito anche nella navbar, senza re-login.
// ─────────────────────────────────────────────────────────────────────────────

import Link from "next/link";
import { SpazioCard } from "./spazio-card";
import { QuotaAiCard } from "./quota-ai-card";
import { useQuotaAi } from "./use-quota-ai";
import { schedaPiano } from "./scheda-piano";
import { MetodiAccesso } from "./metodi-accesso";
import { SegnoPro } from "@/components/segno-pro";
import { chiaveErroreAuth } from "@/features/auth/error-key";
import { useEffect, useRef, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { toast } from "sonner";
import {
  Camera,
  Check,
  ChevronDown,
  CreditCard,
  Globe,
  Globe2,
  Loader2,
  LogOut,
  UserCog,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useI18n, LANGUAGES, TranslationKey } from "@/lib/i18n";
import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";
import { useBilling } from "@/features/subscriptions/api/use-billing";
import { useCheckout } from "@/features/subscriptions/api/use-checkout";
import { useGetSubscription } from "@/features/subscriptions/api/use-get-subscription";
import { AvvisoRincaroDalVivo } from "@/features/prezzi/avviso-rincaro";
import { EmailVerifyPrompt } from "@/features/auth/components/email-verify-prompt";
import { enAccount } from "@/lib/i18n/en-account";
import { enAuth } from "@/lib/i18n/en-auth";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enDash } from "@/lib/i18n/en-dash";

import { PreferenzaContatti } from "@/features/social/preferenza-contatti";
import { enDashboard } from "@/lib/i18n/en-dashboard";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enDashboard);
registraDizionarioExtra(enDash);

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enAccount);
registraDizionarioExtra(enAuth);

// "Per cosa usi Immaginia?" — le 6 opzioni stile Canva (screenshot Marco)
const USAGE_OPTIONS: { value: string; labelKey: TranslationKey }[] = [
  { value: "small-business", labelKey: "account.usage.small" },
  { value: "student", labelKey: "account.usage.student" },
  { value: "teacher", labelKey: "account.usage.teacher" },
  { value: "big-company", labelKey: "account.usage.big" },
  { value: "nonprofit", labelKey: "account.usage.nonprofit" },
  { value: "personal", labelKey: "account.usage.personal" },
];

// Gender (Tranche 1): facoltativo, privato. "" = preferisco non dirlo (default)
const GENDER_OPTIONS: { value: string; labelKey: TranslationKey }[] = [
  { value: "female", labelKey: "account.gender.female" },
  { value: "male", labelKey: "account.gender.male" },
  { value: "nonbinary", labelKey: "account.gender.nonbinary" },
  { value: "other", labelKey: "account.gender.other" },
];

// Paesi: codici ISO; il NOME arriva localizzato da Intl.DisplayNames (zero
// traduzioni da mantenere). Lista ampia con focus Europa (siamo EU-centrici).
const COUNTRY_CODES = [
  "IT", "ES", "FR", "DE", "GB", "PT", "NL", "BE", "CH", "AT", "IE", "PL",
  "CZ", "SK", "HU", "RO", "BG", "GR", "HR", "SI", "RS", "SE", "NO", "DK",
  "FI", "IS", "EE", "LV", "LT", "LU", "MT", "CY", "UA", "BY", "RU", "TR",
  "AL", "MK", "BA", "ME", "US", "CA", "MX", "BR", "AR", "CL", "CO", "AU",
  "NZ", "JP", "CN", "IN", "KR", "ID", "PH", "VN", "TH", "AE", "SA", "IL",
  "EG", "MA", "ZA", "NG", "KE",
];
const countryName = (code: string, lang: string): string => {
  try {
    return new Intl.DisplayNames([lang], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
};

// ── IL RITAGLIO SI CARICA, NON SI INCOLLA (30/7, voce D4) ───────────────────
// Il ritaglio a 256×256 finiva nel database come data URL: 15-25 kB **letti a
// ogni accesso** (sessione, profilo pubblico, galleria per ogni autore) e, il
// 22/7, l'incidente 494 — l'immagine nel token, il token nei cookie, i cookie
// oltre il limite degli header, il sito a 494 per quell'utente.
//
// Adesso il ritaglio passa da `/api/upload` (che pretende una sessione,
// controlla il peso e dal 29/7 rifiuta gli SVG) e nel database va solo
// l'indirizzo. La conversione avviene da sé: chi cambia la propria immagine
// smette di avere un data URL, e chi non la cambia non perde niente.
//
// Il ritaglio resta a 256×256: e' la misura giusta per un avatar, e ridurlo qui
// evita di spedire otto megabyte di foto per farne venti kilobyte.
//
// ── E TORNA UN BLOB, NON UN DATA URL ──
// La prima versione faceva `toDataURL()` e poi `fetch(dataUrl)` per ottenere i
// byte da caricare. Non funziona, e la prova nel browser l'ha smascherata
// subito: la nostra Content-Security-Policy ha `connect-src 'self' https: wss:`
// e **`data:` non c'e'** — quindi quel `fetch` viene bloccato, l'eccezione
// finisce nel `catch` e l'utente vede un errore generico. E' la stessa trappola
// del `blob:` incontrata il 30/7 sulla GIF: avevo perfino scritto in un commento
// che «un data: non tocca la CSP», ed era falso.
//
// `toBlob` da' i byte direttamente: niente base64 (un terzo di memoria in meno),
// niente rete, niente CSP di mezzo.
const resizeAvatar = (file: File): Promise<Blob> =>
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
      cv.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("no blob"))),
        "image/jpeg",
        0.85,
      );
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
  const { shouldBlock, isLoading, beta } = usePaywall();
  const billing = useBilling();
  const checkout = useCheckout();
  const quotaAi = useQuotaAi();

  const email = session.data?.user?.email ?? "";
  const isPro = !shouldBlock && !isLoading;
  // ── IL PRO DELLA BETA NON È IL PRO PAGATO, E LA SCHEDA LO DICE (24/8) ──
  // Con la beta aperta /api/subscriptions/current risponde «attivo» a
  // CHIUNQUE, pagante compreso: il flag `beta` da solo non basta. A separare i
  // due è il piano delle quote, letto dalla STESSA risposta che riempie il
  // contatore qui sopra («33 di 40»): finché le due schede leggono una fonte
  // sola, non possono tornare a contraddirsi — che era il difetto. Se la quota
  // non arriva, il riquadro suo si nasconde e qui resta il testo di sempre:
  // nessuna contraddizione a schermo nemmeno nel guasto.
  //
  // Dal 26/8 la decisione vive in `scheda-piano.ts`, funzione pura e provata:
  // stessa fonte, un ramo in piu' — il piano «ultra», che questi ternari non
  // nominavano, per cui chi ha Ultra leggeva «Piano Pro» (schermate di Marco).
  // VOCE 92, tranche 2: la `fonte` arriva dalla stessa risposta di /current
  // (stesso queryKey, nessuna richiesta in più): è ciò che distingue il Pro
  // della promessa beta da quello che ha una carta dietro.
  const { data: subscription } = useGetSubscription();
  const scheda = schedaPiano(isPro, beta, quotaAi.data?.piano, subscription?.fonte);

  // ── stato del form profilo ──
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [usage, setUsage] = useState("");
  // Dal 30/7 (voce D4) `avatar` e' SEMPRE un indirizzo: quello nuovo arriva da
  // `/api/upload`, quello vecchio puo' ancora essere un data URL letto dal
  // database — si vede, ma non se ne scrivono piu'.
  const [avatar, setAvatar] = useState<string>("");
  const [avatarChanged, setAvatarChanged] = useState(false);
  const [caricandoAvatar, setCaricandoAvatar] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // ── Tranche 1 social (studio 19/7) ──
  const [birthdate, setBirthdate] = useState("");
  const [gender, setGender] = useState("");
  const [handle, setHandle] = useState("");
  const [bio, setBio] = useState("");
  const [publicEmail, setPublicEmail] = useState("");
  const [country, setCountry] = useState("");
  const [website, setWebsite] = useState("");
  const [links, setLinks] = useState<string[]>(["", "", ""]);
  const initialHandle = useRef("");
  const [handleState, setHandleState] =
    useState<"idle" | "checking" | "ok" | "taken" | "format" | "reserved">("idle");
  // lingua: menu a tendina (Marco 19/7) invece della griglia
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  // I provider gia' collegati arrivano dalla stessa GET /api/users/me che
  // riempie il resto della schermata: nessuna chiamata in piu' per tre stringhe.
  const [providers, setProviders] = useState<string[]>([]);
  // Serve a `MetodiAccesso` per sapere se un provider è l'ULTIMO modo di
  // entrare (voce 57). È un sì/no calcolato dal database: l'impronta della
  // password non arriva mai fin qui.
  const [haPassword, setHaPassword] = useState(false);

  // ── IL RITORNO DA GOOGLE/GITHUB (5/8) ──
  // `callbackUrl` riporta a `/account?collegato=<provider>`: qui si conferma
  // che e' andata bene, e si ripulisce l'indirizzo — altrimenti un ricarico
  // della pagina rimostrerebbe il messaggio per un collegamento fatto ieri.
  //
  // ⚠️ Si legge da `window.location`, non da `useSearchParams`: quello obbliga
  // a un confine Suspense su tutto il ramo, ed e' la stessa scelta gia' fatta
  // in `sidebar-routes.tsx` per una sola informazione da leggere una volta.
  //
  // ⚠️ `t` PASSA DA UNA `useRef`, E NON E' PIGRIZIA. Il messaggio va mostrato
  // UNA volta, al ritorno: mettere `t` fra le dipendenze lo rifarebbe comparire
  // a ogni cambio lingua, perche' `t` cambia identita'. La via comoda era
  // zittire la regola con una direttiva in riga, e il budget l'ha bocciata --
  // giustamente: 47 su un tetto di 46. Una `ref` e' stabile, quindi la
  // dipendenza non manca affatto e non c'e' niente da zittire.
  //
  // (E il budget conta la STRINGA: la prima stesura di questo commento la
  //  nominava per dire di non averla usata, e sforava lo stesso. E' la
  //  trappola gia' scritta in CLAUDE.md -- un gate che cerca un testo pesca
  //  anche il commento che spiega perche' quel testo non c'e'.)
  const tRef = useRef(t);
  tRef.current = t;
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const p = q.get("collegato");
    const errore = q.get("erroreCollegamento");
    if (!p && !errore) return;
    if (errore) {
      // ⚠️ STESSA MAPPA DELLA PAGINA DI ACCESSO. Un errore ha un solo testo,
      // ovunque lo si incontri: due tabelle di messaggi per gli stessi codici
      // divergono alla prima aggiunta, e chi legge non capisce perche' lo
      // stesso intoppo si racconta in due modi.
      toast.error(tRef.current(chiaveErroreAuth(errore)));
    } else if (p) {
      const nome = p === "google" ? "Google" : p === "github" ? "GitHub" : p;
      toast.success(tRef.current("account.linked.ok", { p: nome }));
    }
    window.history.replaceState(null, "", "/account");
  }, []);

  // prefill dal server (tutti i campi veri dal DB, non dal token)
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
          setBirthdate(data?.birthdate ?? "");
          setGender(data?.gender ?? "");
          setHandle(data?.handle ?? "");
          setProviders(Array.isArray(data?.linkedProviders) ? data.linkedProviders : []);
          setHaPassword(data?.hasPassword === true);
          initialHandle.current = data?.handle ?? "";
          setBio(data?.bio ?? "");
          setPublicEmail(data?.publicEmail ?? "");
          setCountry(data?.country ?? "");
          setWebsite(data?.website ?? "");
          const l = Array.isArray(data?.links) ? data.links : [];
          setLinks([l[0] ?? "", l[1] ?? "", l[2] ?? ""]);
        }
      } catch {}
      setLoaded(true);
    })();
  }, []);

  // check disponibilità @handle (debounced) mentre l'utente scrive
  useEffect(() => {
    const h = handle.toLowerCase().trim();
    if (!h || h === initialHandle.current) {
      setHandleState("idle");
      return;
    }
    if (!/^[a-z0-9_]{3,30}$/.test(h)) {
      setHandleState("format");
      return;
    }
    setHandleState("checking");
    const timer = setTimeout(async () => {
      try {
        const r = await fetch(`/api/users/handle-available?handle=${encodeURIComponent(h)}`);
        const j = await r.json();
        setHandleState(j.available ? "ok" : j.reason === "reserved" ? "reserved" : "taken");
      } catch {
        setHandleState("idle");
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [handle]);

  const onPickAvatar = async (f: File | undefined) => {
    if (!f) return;
    setCaricandoAvatar(true);
    try {
      const blob = await resizeAvatar(f);
      const modulo = new FormData();
      modulo.append("file", new File([blob], "avatar.jpg", { type: "image/jpeg" }));
      const risposta = await fetch("/api/upload", { method: "POST", body: modulo });
      const esito = await risposta.json().catch(() => null);
      if (!risposta.ok || !esito?.url) {
        // NIENTE RIPIEGO SUL DATA URL. Salvarlo «tanto per non far fallire il
        // salvataggio» rimetterebbe il problema esattamente nei casi in cui lo
        // storage ha un guasto, cioe' quando nessuno sta guardando. Meglio un
        // errore che si vede.
        toast.error(t("account.avatarUploadFailed"));
        return;
      }
      setAvatar(esito.url);
      setAvatarChanged(true);
    } catch {
      toast.error(t("feedback.error"));
    } finally {
      setCaricandoAvatar(false);
    }
  };

  const saveProfile = async () => {
    if (saving) return;
    // handle non valido/preso → blocca con messaggio chiaro
    if (handleState === "taken") return toast.error(t("account.handleTaken"));
    if (handleState === "format") return toast.error(t("account.handleFormat"));
    if (handleState === "reserved") return toast.error(t("account.handleReserved"));
    setSaving(true);
    try {
      const name = `${firstName.trim()} ${lastName.trim()}`.trim();
      const body: Record<string, unknown> = {
        usage,
        birthdate,
        gender,
        handle: handle.toLowerCase().trim(),
        bio,
        publicEmail,
        country,
        website,
        links: links.map((l) => l.trim()).filter(Boolean),
      };
      if (name) body.name = name;
      if (avatarChanged) body.image = avatar;
      const r = await fetch("/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        if (j.error === "handle-taken") return toast.error(t("account.handleTaken"));
        if (j.error === "birthdate-invalid") return toast.error(t("account.birthInvalid"));
        throw new Error("save failed");
      }
      initialHandle.current = handle.toLowerCase().trim();
      setHandleState("idle");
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

  // età calcolata dalla data di nascita (per l'avviso 14+)
  const age = (() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(birthdate)) return null;
    const b = new Date(birthdate + "T00:00:00Z");
    const now = new Date();
    let a = now.getUTCFullYear() - b.getUTCFullYear();
    const m = now.getUTCMonth() - b.getUTCMonth();
    if (m < 0 || (m === 0 && now.getUTCDate() < b.getUTCDate())) a--;
    return a;
  })();

  // chiudi il menu lingua al click fuori
  useEffect(() => {
    if (!langOpen) return;
    const onDown = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node))
        setLangOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [langOpen]);

  const initial = (firstName || email || "?").charAt(0).toUpperCase();
  const currentLang = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

  return (
    <div data-testid="account-root" className="mx-auto min-w-0 max-w-3xl space-y-5 sm:space-y-8">
      <header className="flex items-center gap-3">
        <UserCog className="size-7 text-marchio-testo" />
        <h1 className="text-[23px] font-bold text-foreground sm:text-[26px]">{t("dash.account")}</h1>
      </header>

      <MetodiAccesso
        collegati={providers}
        haPassword={haPassword}
        onCambiati={setProviders}
      />

      {/* ── Profilo (Marco 19/7: nome+cognome, uso, avatar) ── */}
      <section className="rounded-2xl border bg-card p-4 sm:p-6">
        <h2 className="mb-4 text-[18px] font-semibold text-foreground">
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
            <span className="flex size-24 items-center justify-center overflow-hidden rounded-full bg-blue-500 text-[34px] font-semibold text-primary-foreground">
              {avatar ? (
// eslint-disable-next-line @next/next/no-img-element
                <img src={avatar} alt="" className="size-full object-cover" />
              ) : (
                initial
              )}
            </span>
            {/* Mentre il ritaglio si carica si vede che sta succedendo qualcosa
                (30/7): prima l'immagine compariva subito perche' era un data URL
                gia' in memoria; adesso c'e' una richiesta di mezzo, e un
                pulsante che non risponde per un secondo si legge come rotto. */}
            <span
              data-testid="avatar-busy"
              className={cn(
                "absolute inset-0 flex items-center justify-center rounded-full bg-palcoscenico/45 transition",
                caricandoAvatar ? "opacity-100" : "opacity-0 group-hover:opacity-100",
              )}
            >
              {caricandoAvatar ? (
                <Loader2 className="size-7 animate-spin text-primary-foreground" />
              ) : (
                <Camera className="size-7 text-primary-foreground" />
              )}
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
                <label className="mb-1 block text-min font-medium text-muted-foreground">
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
                <label className="mb-1 block text-min font-medium text-muted-foreground">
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
              <label className="mb-1 block text-min font-medium text-muted-foreground">
                {t("account.usageTitle")}
              </label>
              <select
                data-testid="profile-usage"
                value={usage}
                onChange={(e) => setUsage(e.target.value)}
                className="w-full rounded-xl border bg-card px-3 h-11 text-[15px] outline-none focus:border-primary/50"
              >
                <option value="">{t("account.usage.none")}</option>
                {USAGE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {t(o.labelKey)}
                  </option>
                ))}
              </select>
            </div>

            {/* dati PRIVATI: data di nascita + gender (Tranche 1) */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-min font-medium text-muted-foreground">
                  {t("account.birthdate")}
                </label>
                <input
                  type="date"
                  data-testid="profile-birthdate"
                  value={birthdate}
                  max={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setBirthdate(e.target.value)}
                  className="w-full rounded-xl border bg-card px-3 h-11 text-[15px] outline-none focus:border-primary/50"
                />
                {age !== null && age < 14 && (
                  <p className="mt-1 text-[12px] leading-snug text-amber-600">
                    {t("account.birthMin")}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-min font-medium text-muted-foreground">
                  {t("account.genderTitle")}
                </label>
                <select
                  data-testid="profile-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full rounded-xl border bg-card px-3 h-11 text-[15px] outline-none focus:border-primary/50"
                >
                  <option value="">{t("account.gender.none")}</option>
                  {GENDER_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {t(o.labelKey)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="text-[12px] leading-snug text-muted-foreground">
              🔒 {t("account.privateNote")}
            </p>

            <p className="truncate text-[14px] text-muted-foreground">{email}</p>

            {/* Verifica email ([A14]): stato + invio link di conferma */}
            <EmailVerifyPrompt />

            <div className="flex justify-end">
              <button
                type="button"
                data-testid="profile-save"
                disabled={saving || !loaded}
                onClick={() => void saveProfile()}
                className="flex items-center gap-2 rounded-xl bg-primary px-4 h-11 text-[15px] font-semibold text-primary-foreground disabled:opacity-50"
              >
                {saving && <Loader2 className="size-4 animate-spin" />}
                {t("account.save")}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Profilo PUBBLICO (Tranche 1 social, Marco 19/7) ── */}
      <section className="rounded-2xl border bg-card p-4 sm:p-6">
        <div className="mb-1 flex items-center gap-2">
          <Globe2 className="size-5 text-marchio-testo" />
          <h2 className="text-[18px] font-semibold text-foreground">
            {t("account.publicTitle")}
          </h2>
        </div>
        <p className="mb-4 text-[13px] leading-snug text-muted-foreground">
          {t("account.publicNote")}
        </p>

        <div className="space-y-4">
          {/* @handle con check disponibilità live */}
          <div>
            <label className="mb-1 block text-min font-medium text-muted-foreground">
              {t("account.handle")}
            </label>
            <div
              className={cn(
                "flex items-center rounded-xl border bg-card pl-3 pr-2 h-11 focus-within:border-primary/50",
                handleState === "ok" && "border-green-400",
                (handleState === "taken" || handleState === "format" || handleState === "reserved") &&
                  "border-red-400",
              )}
            >
              <span className="text-[15px] text-muted-foreground">@</span>
              <input
                data-testid="profile-handle"
                value={handle}
                onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
                maxLength={30}
                placeholder="tuonome"
                className="min-w-0 flex-1 bg-transparent px-1 text-[15px] outline-none"
              />
              {handleState === "checking" && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
              {handleState === "ok" && <Check className="size-4 text-green-500" />}
              {(handleState === "taken" || handleState === "reserved" || handleState === "format") && (
                <span className="text-[16px] text-red-500">✕</span>
              )}
            </div>
            <p
              data-testid="handle-status"
              className={cn(
                "mt-1 text-[12px] leading-snug",
                handleState === "ok" ? "text-green-600" : "text-muted-foreground",
                (handleState === "taken" || handleState === "format" || handleState === "reserved") &&
                  "text-red-600",
              )}
            >
              {handleState === "ok"
                ? t("account.handleOk")
                : handleState === "taken"
                ? t("account.handleTaken")
                : handleState === "reserved"
                ? t("account.handleReserved")
                : handleState === "format"
                ? t("account.handleFormat")
                : t("account.handleHint", { url: `immaginia.com/u/${handle || "tuonome"}` })}
            </p>
          </div>

          {/* bio */}
          <div>
            <label className="mb-1 block text-min font-medium text-muted-foreground">
              {t("account.bio")}
            </label>
            <textarea
              data-testid="profile-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              maxLength={300}
              placeholder={t("account.bioPlaceholder")}
              className="w-full resize-y rounded-xl border p-3 text-[15px] outline-none focus:border-primary/50"
            />
            <p className="mt-0.5 text-right text-[12px] text-muted-foreground">{bio.length}/300</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* email pubblica (opt-in) */}
            <div>
              <label className="mb-1 block text-min font-medium text-muted-foreground">
                {t("account.publicEmail")}
              </label>
              <input
                type="email"
                data-testid="profile-public-email"
                value={publicEmail}
                onChange={(e) => setPublicEmail(e.target.value)}
                maxLength={200}
                placeholder={t("account.publicEmailPlaceholder")}
                className="w-full rounded-xl border px-3 h-11 text-[15px] outline-none focus:border-primary/50"
              />
              <p className="mt-1 text-[12px] leading-snug text-amber-600">
                {t("account.publicEmailWarn")}
              </p>
            </div>
            {/* paese */}
            <div>
              <label className="mb-1 block text-min font-medium text-muted-foreground">
                {t("account.country")}
              </label>
              <select
                data-testid="profile-country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full rounded-xl border bg-card px-3 h-11 text-[15px] outline-none focus:border-primary/50"
              >
                <option value="">{t("account.gender.none")}</option>
                {COUNTRY_CODES.map((code) => ({ code, name: countryName(code, lang) }))
                  .sort((a, b) => a.name.localeCompare(b.name, lang))
                  .map(({ code, name }) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {/* sito + link social */}
          <div>
            <label className="mb-1 block text-min font-medium text-muted-foreground">
              {t("account.website")}
            </label>
            <input
              data-testid="profile-website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              maxLength={200}
              placeholder="https://…"
              className="w-full rounded-xl border px-3 h-11 text-[15px] outline-none focus:border-primary/50"
            />
          </div>
          <div>
            <label className="mb-1 block text-min font-medium text-muted-foreground">
              {t("account.links")}
            </label>
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <input
                  key={i}
                  data-testid={`profile-link-${i}`}
                  value={links[i]}
                  onChange={(e) =>
                    setLinks((arr) => arr.map((v, j) => (j === i ? e.target.value : v)))
                  }
                  maxLength={200}
                  placeholder={
                    ["https://instagram.com/…", "https://tiktok.com/@…", "https://behance.net/…"][i]
                  }
                  className="w-full rounded-xl border px-3 h-11 text-[15px] outline-none focus:border-primary/50"
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              data-testid="public-save"
              disabled={saving || !loaded}
              onClick={() => void saveProfile()}
              className="flex items-center gap-2 rounded-xl bg-primary px-4 h-11 text-[15px] font-semibold text-primary-foreground disabled:opacity-50"
            >
              {saving && <Loader2 className="size-4 animate-spin" />}
              {t("account.save")}
            </button>
          </div>
        </div>
      </section>

      {/* Voce 36: subito sotto il profilo pubblico, perche' e' la stessa
          domanda vista dall'altro lato — «che cosa succede quando qualcuno mi
          trova». Sta in un file suo: nel file grande entra solo la riga che la
          richiama. */}
      <PreferenzaContatti />

      <SpazioCard />
      {/* Accanto allo Spazio, perche' sono la stessa domanda: quanto me ne
          resta. Voce 88, 8/8. */}
      <QuotaAiCard />


      {/* ── Abbonamento (ex "Billing" della sidebar) ── */}
      <section className="rounded-2xl border bg-card p-4 sm:p-6">
        <h2 className="mb-4 flex items-center gap-2 text-[18px] font-semibold text-foreground">
          {/* Voce 132 (15/9): la corona del vecchio segno diventa la gemma.
              Pro = gemma piena; non-Pro = gemma attenuata: l'informazione
              resta, il linguaggio è quello del segno unico. */}
          <span className={cn(isPro ? "" : "opacity-40")}>
            <SegnoPro taglia="l" />
          </span>
          {t("account.subscription")}
        </h2>
        {/* VOCE 102, lettera 483: il preavviso dell'aumento si Vede — la data
            e il prezzo nuovo vengono da /subscriptions/current, che li porta
            dalla voce 222. Senza preavviso la riga non esiste. */}
        <AvvisoRincaroDalVivo />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[17px] font-semibold text-foreground" data-testid="piano-titolo">
              {t(scheda.titolo)}
            </p>
            <p
              className="text-[14px] leading-snug text-muted-foreground"
              data-testid="piano-descrizione"
            >
              {t(scheda.descrizione)}
            </p>
          </div>
          {/* A chi ha il Pro dalla beta niente «Gestisci fatturazione»: non ha
              un cliente Stripe, il portale fallirebbe. Gli si offre la via per
              pagare davvero, che è anche l'unica risposta vera alla frase qui
              sopra «quando la beta chiude». */}
          {scheda.fatturazione ? (
            <>
              {billing.pianoAssegnato && (
                <p
                  data-testid="piano-assegnato-nota"
                  className="text-[14px] text-muted-foreground"
                >
                  {t("account.pianoAssegnato")}
                </p>
              )}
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
            </>
          ) : (
            <button
              type="button"
              data-testid="account-upgrade"
              disabled={checkout.isPending}
              onClick={() => checkout.mutate({ piano: "pro", periodicita: "mensile" })}
              className="flex items-center gap-2 rounded-xl bg-primary px-4 h-11 text-[15px] font-semibold text-primary-foreground disabled:opacity-50"
            >
              {checkout.isPending ? <Loader2 className="size-4 animate-spin" /> : <SegnoPro taglia="s" />}
              {t("dash.upgrade")}
            </button>
          )}
        </div>
        {/* ── ⚠️ LA PORTA DEL RECESSO (10/8) ──────────────────────────────────
            Il registro delle richieste e la rotta che le deposita esistevano
            dal 10/8 e **niente li chiamava**: un diritto che si può esercitare
            solo componendo un'email è un diritto che molti non esercitano, e i
            quattordici giorni corrono lo stesso. È un `Link` e non un pulsante
            di proposito: il modulo vive su una rotta sua, così non pesa sul
            JavaScript iniziale di questa pagina. */}
        <p className="mt-4 text-[15px]">
          <Link
            href="/recesso"
            data-testid="account-recesso"
            className="font-medium text-marchio-testo hover:underline"
          >
            {t("account.recesso")}
          </Link>
        </p>
      </section>

      {/* La scheda «Accesso AI e MCP» che stava qui e' entrata in /admin il
          24/8 (decisione di Marco): la vede solo chi apre il pannello di
          controllo. Vedi `app/admin/admin-mcp-panel.tsx`. */}

      {/* ── Lingua ── */}
      <section className="rounded-2xl border bg-card p-4 sm:p-6">
        <h2 className="mb-4 flex items-center gap-2 text-[18px] font-semibold text-foreground">
          <Globe className="size-5 text-marchio-testo" />
          {t("account.language")}
        </h2>
        {/* menu a tendina (Marco 19/7): mostra la lingua corrente, si apre
            in una lista scrollabile con bandiere */}
        <div ref={langRef} data-testid="account-langs" className="relative max-w-sm">
          <button
            type="button"
            data-testid="lang-dropdown"
            onClick={() => setLangOpen((o) => !o)}
            className="flex w-full items-center gap-2.5 rounded-xl border bg-card px-3 h-11 text-[15px] transition hover:border-primary/50"
          >
            {currentLang.flagSrc ? (
// eslint-disable-next-line @next/next/no-img-element
              <img src={currentLang.flagSrc} alt="" className="h-4 w-6 shrink-0 rounded-sm object-cover" />
            ) : (
              <span aria-hidden className="h-4 w-6 shrink-0 text-center text-[15px] leading-4">{currentLang.flag}</span>
            )}
            <span className="flex-1 text-left font-medium">{currentLang.label}</span>
            <ChevronDown className={cn("size-4 text-muted-foreground transition", langOpen && "rotate-180")} />
          </button>
          {langOpen && (
            <div
              data-testid="lang-menu"
              className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[320px] overflow-y-auto rounded-xl border bg-card p-1.5 shadow-xl"
            >
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  data-testid={`account-lang-${l.code}`}
                  onClick={() => {
                    setLang(l.code);
                    setLangOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg px-2.5 h-10 text-[14px] text-left transition",
                    lang === l.code
                      ? "bg-primary/5 font-medium text-marchio-testo"
                      : "hover:bg-muted",
                  )}
                >
                  {l.flagSrc ? (
// eslint-disable-next-line @next/next/no-img-element
                    <img src={l.flagSrc} alt="" className="h-4 w-6 shrink-0 rounded-sm object-cover" />
                  ) : (
                    <span aria-hidden className="h-4 w-6 shrink-0 text-center text-[15px] leading-4">{l.flag}</span>
                  )}
                  <span className="flex-1 truncate">{l.label}</span>
                  {lang === l.code && <Check className="size-4 text-marchio-testo" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── Logout ── */}
      <section>
        <button
          type="button"
          data-testid="account-logout"
          onClick={() => signOut()}
          className="flex items-center gap-2 rounded-xl border px-4 h-11 text-[15px] font-medium text-red-600 hover:border-red-300 hover:bg-red-500/10"
        >
          <LogOut className="size-4" />
          {t("dash.logout")}
        </button>
      </section>
    </div>
  );
};

export default AccountPage;
