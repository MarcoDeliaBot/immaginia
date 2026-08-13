"use client";

import { useEffect, useRef, useState } from "react";
import { signIn } from "next-auth/react";
import { Check, Loader, Unlink } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { puoScollegare, type StatoAccessi } from "@/features/auth/scollega-logica";

// ─────────────────────────────────────────────────────────────────────────────
// I MODI PER ENTRARE: COLLEGA (5/8) E SCOLLEGA (13/8, voce 57).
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
//
// ── PERCHÉ ADESSO C'È ANCHE «SCOLLEGA» ──
// Fino al 12/8 non c'era, e il motivo scritto qui era: scollegare può chiudere
// fuori di casa, quindi prima va costruito il divieto di togliere l'ULTIMO
// metodo rimasto. **Quel divieto adesso c'è**, e non è in questo file: sta in
// `src/lib/server/scollega-provider.ts`, dentro una coda sulla riga dell'utente
// che regge anche due richieste simultanee. La regola che applica è in
// `src/features/auth/scollega-logica.ts`.
//
// ⚠️ **QUELLO CHE SI DECIDE QUI NON PROTEGGE NIENTE, E NON DEVE FINGERE DI
// FARLO.** `puoScollegare` serve a non mostrare un pulsante che verrebbe
// rifiutato — è cortesia verso chi guarda, non sicurezza: questo codice gira nel
// browser, dove chiunque può cambiarne il risultato o chiamare la rotta da solo.
// Se qualcuno ci riesce, è il server a dire di no.
//
// ⚠️ `collegati` arriva da `/api/users/me` già **senza ripetizioni**, mentre il
// server ragiona sulle RIGHE della tabella. Per la domanda che si fa qui —
// «esiste un altro metodo diverso da questo?» — le due cose danno la stessa
// risposta, perché togliere i doppioni non fa sparire un nome diverso. Non
// varrebbe per un CONTEGGIO, ed è il motivo per cui qui non si conta niente.
// ─────────────────────────────────────────────────────────────────────────────

const PROVIDER = [
  { id: "google", nome: "Google" },
  { id: "github", nome: "GitHub" },
] as const;

/** `conferma`: la domanda è a schermo. `in-corso`: la richiesta sta viaggiando. */
type Azione = { provider: string; passo: "conferma" | "in-corso" } | null;

export const MetodiAccesso = ({
  collegati,
  haPassword,
  onCambiati,
}: {
  collegati: string[];
  haPassword: boolean;
  onCambiati?: (collegati: string[]) => void;
}) => {
  const { t } = useI18n();
  // ⚠️ Un solo stato per tutti i pulsanti di COLLEGAMENTO: mentre uno sta
  // portando via dalla pagina, l'altro non deve poter partire.
  const [inCorso, setInCorso] = useState<string | null>(null);
  const [azione, setAzione] = useState<Azione>(null);
  const [stato, setStato] = useState("");
  const [errore, setErrore] = useState("");
  const annullaRef = useRef<HTMLButtonElement>(null);

  // ── ⚠️ LA GUARDIA CONTRO IL DOPPIO CLIC, E PERCHÉ NON PUÒ ESSERE UNO STATO ──
  // Qui c'era scritto che «il doppio clic lo ferma lo stesso stato». **Era
  // falso**, e l'ha dimostrato la prova in browser del 13/8: due cancellazioni
  // partite invece di una.
  //
  // Il motivo è che `setAzione(...)` è un aggiornamento di React: **non cambia
  // niente finché React non ridisegna**, e React ridisegna solo DOPO che il
  // compito JavaScript in corso è finito. Due clic dentro lo stesso compito —
  // un mouse che rimbalza, uno strumento di assistenza, uno script — trovano
  // quindi il pulsante ancora montato e lo stato ancora vuoto, ed entrano tutti
  // e due. Per la stessa ragione **nemmeno `disabled` può essere la
  // protezione**: è un attributo che si applica al ridisegno, cioè troppo tardi.
  //
  // Una `ref` invece cambia valore nell'istante in cui la si scrive. È l'unica
  // cosa in React che sia sincrona, ed è per questo che la guardia sta qui e non
  // in uno stato.
  const inVolo = useRef(false);

  const accessi: StatoAccessi = { righeCollegate: collegati, haPassword };
  const occupato = azione?.passo === "in-corso";

  // Il fuoco va sull'ANNULLA, non sulla conferma: chi arriva da tastiera ha
  // appena premuto Invio su «Scollega», e un secondo Invio involontario deve
  // annullare — non confermare. Una conferma che si supera per inerzia non è
  // una conferma.
  useEffect(() => {
    if (azione?.passo === "conferma") annullaRef.current?.focus();
  }, [azione?.provider, azione?.passo]);

  const scollega = async (id: string, nome: string) => {
    // Prima riga della funzione, prima di qualunque `await`: da qui in giù il
    // secondo clic trova la porta chiusa.
    if (inVolo.current) return;
    inVolo.current = true;
    setAzione({ provider: id, passo: "in-corso" });
    setErrore("");
    setStato(t("account.linked.working", { p: nome }));
    try {
      const r = await fetch(`/api/users/me/collegamenti/${id}`, { method: "DELETE" });
      const corpo = await r.json().catch(() => ({}) as Record<string, unknown>);
      const esito = corpo?.esito;
      if (r.ok && (esito === "fatto" || esito === "gia-scollegato")) {
        onCambiati?.(collegati.filter((p) => p !== id));
        setStato(
          t(esito === "fatto" ? "account.linked.removed" : "account.linked.already", { p: nome }),
        );
      } else if (esito === "ultimo-metodo") {
        // Il server ha detto di no. Non è un guasto: è la protezione che ha
        // funzionato, e va raccontata come tale.
        setStato("");
        setErrore(t("account.linked.lastRefused"));
      } else {
        setStato("");
        setErrore(t("account.linked.failed", { p: nome }));
      }
    } catch {
      setStato("");
      setErrore(t("account.linked.failed", { p: nome }));
    } finally {
      // ⚠️ Nel `finally`, non dopo la risposta buona: se la richiesta esplode, la
      // porta deve riaprirsi lo stesso, altrimenti il pulsante resta morto per
      // sempre e l'unico rimedio è ricaricare la pagina.
      inVolo.current = false;
      setAzione(null);
    }
  };

  return (
    <section data-testid="metodi-accesso" className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 className="mb-1 text-[18px] font-semibold text-slate-800">
        {t("account.linked.title")}
      </h2>
      <p className="mb-4 text-[14px] leading-snug text-slate-600">
        {t("account.linked.desc")}
      </p>

      <ul className="flex flex-col gap-2.5">
        {PROVIDER.map(({ id, nome }) => {
          const gia = collegati.includes(id);
          const togliibile = gia && puoScollegare(accessi, id);
          const chiedendo = azione?.provider === id && azione.passo === "conferma";

          return (
            <li key={id} className="flex flex-col gap-2">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                {gia ? (
                  // Già collegato: NON è un pulsante. Un pulsante che non fa
                  // niente invita a premerlo e insegna a diffidare del resto
                  // della pagina.
                  <p
                    data-testid={`collegato-${id}`}
                    className="inline-flex flex-1 items-center gap-2 rounded-[11px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-[14.5px] font-medium text-emerald-800"
                  >
                    <Check className="size-4 shrink-0" aria-hidden />
                    {t("account.linked.done", { p: nome })}
                  </p>
                ) : (
                  <button
                    type="button"
                    data-testid={`collega-${id}`}
                    disabled={inCorso !== null || occupato}
                    onClick={() => {
                      setInCorso(id);
                      signIn(id, { callbackUrl: `/account?collegato=${id}` });
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-[11px] border border-slate-200 bg-white px-4 py-3 text-[14.5px] font-medium text-slate-800 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {inCorso === id && <Loader className="size-4 animate-spin" aria-hidden />}
                    {t("account.linked.connect", { p: nome })}
                  </button>
                )}

                {togliibile && !chiedendo && (
                  <button
                    type="button"
                    data-testid={`scollega-${id}`}
                    disabled={occupato || inCorso !== null}
                    aria-busy={azione?.provider === id && occupato}
                    onClick={() => {
                      setStato("");
                      setErrore("");
                      setAzione({ provider: id, passo: "conferma" });
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-[11px] border border-slate-200 bg-white px-4 py-3 text-[14.5px] font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                  >
                    {azione?.provider === id && occupato ? (
                      <Loader className="size-4 animate-spin" aria-hidden />
                    ) : (
                      <Unlink className="size-4 shrink-0" aria-hidden />
                    )}
                    {t("account.linked.disconnect", { p: nome })}
                  </button>
                )}
              </div>

              {/* Perché il pulsante non c'è: senza questa riga chi ha solo
                  Google vede una schermata che non gli offre niente e non gli
                  dice perché. */}
              {gia && !togliibile && (
                <p
                  data-testid={`ultimo-metodo-${id}`}
                  className="rounded-[11px] bg-slate-50 px-4 py-2.5 text-[13.5px] leading-snug text-slate-600"
                >
                  {t("account.linked.lastOne")}
                </p>
              )}

              {chiedendo && (
                <div
                  role="group"
                  aria-labelledby={`scollega-domanda-${id}`}
                  data-testid={`conferma-scollega-${id}`}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setAzione(null);
                  }}
                  className="rounded-[11px] border border-slate-200 bg-slate-50 p-4"
                >
                  <p
                    id={`scollega-domanda-${id}`}
                    className="text-[14.5px] font-medium text-slate-800"
                  >
                    {t("account.linked.confirmQ", { p: nome })}
                  </p>
                  <p className="mt-1 text-[13.5px] leading-snug text-slate-600">
                    {t("account.linked.confirmHint", { p: nome })}
                  </p>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <button
                      ref={annullaRef}
                      type="button"
                      data-testid={`annulla-scollega-${id}`}
                      onClick={() => setAzione(null)}
                      className="inline-flex items-center justify-center rounded-[11px] border border-slate-300 bg-white px-4 py-3 text-[14.5px] font-medium text-slate-800 transition hover:bg-slate-100"
                    >
                      {t("common.cancel")}
                    </button>
                    <button
                      type="button"
                      data-testid={`conferma-scollega-si-${id}`}
                      // Non è QUESTO che ferma il doppio clic — vedi la guardia
                      // `inVolo` più sopra: `disabled` arriva col ridisegno, cioè
                      // troppo tardi. Serve a dire lo stato «sto lavorando» anche
                      // a chi usa un lettore di schermo, invece di lasciare un
                      // pulsante che sembra ancora premibile.
                      disabled={occupato}
                      aria-busy={occupato}
                      onClick={() => void scollega(id, nome)}
                      className="inline-flex items-center justify-center rounded-[11px] border border-rose-200 bg-rose-50 px-4 py-3 text-[14.5px] font-medium text-rose-800 transition hover:bg-rose-100"
                    >
                      {t("account.linked.confirmYes", { p: nome })}
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {/* Due regioni SEPARATE e sempre presenti, non una che cambia ruolo: un
          `role` che cambia sotto i piedi del lettore di schermo può non venire
          riannunciato, e il messaggio si perde proprio per chi ne ha bisogno.
          Vuote non occupano spazio. */}
      <p
        data-testid="scollega-stato"
        role="status"
        aria-live="polite"
        className={stato ? "mt-3 text-[14px] leading-snug text-emerald-800" : ""}
      >
        {stato}
      </p>
      <p
        data-testid="scollega-errore"
        role="alert"
        className={errore ? "mt-3 text-[14px] leading-snug text-rose-800" : ""}
      >
        {errore}
      </p>
    </section>
  );
};
