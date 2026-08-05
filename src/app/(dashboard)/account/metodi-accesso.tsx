"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { Check, Loader } from "lucide-react";

import { useI18n } from "@/lib/i18n";

// ─────────────────────────────────────────────────────────────────────────────
// «COLLEGA GOOGLE / COLLEGA GITHUB» (5/8, Marco — opzione 1: solo collegare).
//
// ── PERCHÉ NON C'È «SCOLLEGA», ED È UNA SCELTA ──
// Marco ha scelto esplicitamente di non implementarlo, e il motivo è che
// scollegare può chiudere fuori di casa: chi collega Google e poi toglie la
// password — o chi non ne ha mai avuta una — il giorno in cui Google gli nega
// l'accesso non ha più nessuna porta. Aggiungerlo vuol dire prima costruire il
// divieto di togliere l'ULTIMO metodo rimasto. Finché quel divieto non c'è, non
// c'è nemmeno il pulsante: una funzione che può far perdere l'account non si
// consegna «tanto poi lo sistemiamo».
//
// ── COME AVVIENE IL COLLEGAMENTO, E PERCHÉ NON SCRIVIAMO CODICE PER FARLO ──
// Misurato il 5/8 su `@auth/core 0.41.3` (vedi `tests/auth-account-linking.test.ts`):
// quando il giro OAuth parte da una sessione autenticata, Auth.js risolve
// l'utente dal cookie e chiama `linkAccount` da solo. Non serve nessun callback
// `signIn` scritto a mano, e scriverlo duplicherebbe una garanzia già presente
// su un percorso — l'autenticazione — dove ogni riga in più è una riga che può
// sbagliare. Qui c'è solo `signIn(provider)`: il resto lo fa la libreria.
//
// ⚠️ `callbackUrl` riporta ESPLICITAMENTE a `/account`, con il nome del provider
// nella query. Senza, dopo il consenso di Google si atterra in Dashboard — cioè
// lontano dalla schermata da cui si era partiti, senza sapere se è andata bene.
// ─────────────────────────────────────────────────────────────────────────────

const PROVIDER = [
  { id: "google", nome: "Google" },
  { id: "github", nome: "GitHub" },
] as const;

export const MetodiAccesso = ({ collegati }: { collegati: string[] }) => {
  const { t } = useI18n();
  // ⚠️ Un solo stato per tutti e due i pulsanti: mentre uno sta portando via
  // dalla pagina, l'altro non deve poter partire. Il doppio clic sullo STESSO
  // pulsante lo ferma lo stesso stato, e il `disabled` lo dice anche a chi usa
  // un lettore di schermo invece di limitarsi a ignorare il secondo clic.
  const [inCorso, setInCorso] = useState<string | null>(null);

  return (
    <section data-testid="metodi-accesso" className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 className="mb-1 text-[18px] font-semibold text-slate-800">
        {t("account.linked.title")}
      </h2>
      <p className="mb-4 text-[14px] leading-snug text-slate-600">
        {t("account.linked.desc")}
      </p>

      <div className="flex flex-col gap-2.5 sm:flex-row">
        {PROVIDER.map(({ id, nome }) => {
          const gia = collegati.includes(id);
          return gia ? (
            // Già collegato: NON è un pulsante. Un pulsante che non fa niente
            // invita a premerlo e insegna a diffidare del resto della pagina.
            <p
              key={id}
              data-testid={`collegato-${id}`}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-[11px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-[14.5px] font-medium text-emerald-800"
            >
              <Check className="size-4 shrink-0" aria-hidden />
              {t("account.linked.done", { p: nome })}
            </p>
          ) : (
            <button
              key={id}
              type="button"
              data-testid={`collega-${id}`}
              disabled={inCorso !== null}
              onClick={() => {
                setInCorso(id);
                signIn(id, { callbackUrl: `/account?collegato=${id}` });
              }}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-[11px] border border-slate-200 bg-white px-4 py-3 text-[14.5px] font-medium text-slate-800 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {inCorso === id && <Loader className="size-4 animate-spin" aria-hidden />}
              {t("account.linked.connect", { p: nome })}
            </button>
          );
        })}
      </div>
    </section>
  );
};
