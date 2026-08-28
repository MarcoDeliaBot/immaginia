"use client";

// ─────────────────────────────────────────────────────────────────────────────
// PORTA UN AMICO, E I BETA TESTER (30/7 — decisioni di Marco).
//
// ── PERCHÉ UNA PAGINA SOLA PER DUE PROGRAMMI ──
// Sono due modi di guadagnare la stessa cosa — mesi di Pro. Due pagine
// vorrebbero dire due posti dove guardare per sapere «quanto ho», e la
// domanda è una sola.
//
// ── IL NUMERO GRANDE È IL SALDO ──
// Non quello che potresti guadagnare: un programma premi che mette in cima la
// promessa invece del saldo si legge come pubblicità, mettere il saldo lo rende
// un conto, e un conto si controlla.
//
// ⚠️ E dal 9/8 è il saldo **che resta**, non il totale maturato. I mesi si
// spendono — diventano un buono alla cassa — e fino a oggi la pagina continuava
// a mostrarli anche dopo. Chi legge «hai 3 mesi», va alla cassa e non vede
// nessuno sconto non pensa «li avevo già usati»: pensa che glieli abbiamo
// tolti. Il totale maturato resta scritto, ma sotto, dove è una storia e non
// una promessa.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Gift, MessageSquareHeart } from "lucide-react";

import {
  MESI_PER_INVITO,
  SCALA_BETA,
  TETTO_MESI_INVITI,
} from "@/features/premi/premi";
import {
  CONDIZIONI_SEGNALAZIONE,
  eCondizione,
  eEsito,
  frasePerEsito,
} from "@/features/premi/segnalazioni";

/** Una segnalazione mia, come la manda `/api/premi/segnalazioni`. */
interface MiaSegnalazione {
  id: string;
  estratto: string;
  quando: string;
  esito: string | null;
  condizioneMancante: string | null;
}

interface Stato {
  codice: string | null;
  invitati: number;
  invitatiPaganti: number;
  segnalazioniAccettate: number;
  haUsatoUnCodice: boolean;
  mesiInviti: number;
  mesiBeta: number;
  mesiTotali: number;
  mesiSpesi: number;
  mesiDisponibili: number;
  prossimo: { mancano: number; mesi: number } | null;
}

export const PremiClient = () => {
  const [dati, setDati] = useState<Stato | null>(null);
  // ⚠️ Caricato a parte, e non dentro `/api/premi`: quella risposta la legge
  // ogni apertura della pagina, mentre questa e' una lista che puo' avere
  // cinquanta righe. Tenerle separate vuol dire che un elenco lungo non
  // rallenta il saldo, che e' la cosa per cui la gente apre questa pagina.
  const [segnalazioni, setSegnalazioni] = useState<MiaSegnalazione[]>([]);
  const [caricando, setCaricando] = useState(true);
  const [copiato, setCopiato] = useState(false);
  const [codiceScritto, setCodiceScritto] = useState("");
  const [esito, setEsito] = useState<string | null>(null);
  // L'indirizzo si legge DOPO il montaggio: `window` non esiste sul server, e
  // leggerlo durante il disegno è il difetto #418.
  const [origine, setOrigine] = useState("");
  useEffect(() => setOrigine(window.location.origin), []);

  const carica = useCallback(async () => {
    try {
      const r = await fetch("/api/premi");
      const corpo = r.ok ? await r.json() : null;
      setDati(corpo?.data ?? null);
    } catch {
      setDati(null);
    }
    try {
      const r = await fetch("/api/premi/segnalazioni");
      const corpo = r.ok ? await r.json() : null;
      setSegnalazioni(Array.isArray(corpo?.data) ? corpo.data : []);
    } catch {
      setSegnalazioni([]);
    }
    setCaricando(false);
  }, []);
  useEffect(() => {
    void carica();
  }, [carica]);

  const invito = dati?.codice ? `${origine}/sign-up?invito=${dati.codice}` : "";

  const copia = async () => {
    if (!invito) return;
    try {
      await navigator.clipboard.writeText(invito);
      setCopiato(true);
      window.setTimeout(() => setCopiato(false), 2000);
    } catch {
      setEsito("Non sono riuscito a copiare: seleziona il link a mano.");
    }
  };

  const usaCodice = async () => {
    setEsito(null);
    try {
      const r = await fetch("/api/premi/usa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codice: codiceScritto }),
      });
      const corpo = await r.json().catch(() => null);
      if (r.ok) {
        setEsito("Codice accettato: il tuo amico riceverà il suo mese quando ti abbonerai.");
        setCodiceScritto("");
        await carica();
      } else {
        setEsito(corpo?.motivo ?? "Il codice non è stato accettato.");
      }
    } catch {
      setEsito("Il codice non è stato accettato.");
    }
  };

  if (caricando) {
    return <p className="p-6 text-[15px] text-muted-foreground">Carico i tuoi premi…</p>;
  }

  return (
    <div className="space-y-6" data-testid="premi">
      <div>
        <h1 className="text-[26px] font-bold tracking-tight text-foreground">Premi</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          Due modi di guadagnare mesi di Pro: portare qualcuno, o aiutarci a
          migliorare Immaginia.
        </p>
      </div>

      {/* ── IL SALDO, PRIMA DELLA PROMESSA ── */}
      <div className="rounded-2xl border bg-gradient-to-br from-violet-600 to-violet-800 p-6 text-primary-foreground">
        <p className="text-[15px] opacity-90">Mesi di Pro da usare</p>
        <p data-testid="premi-totale" className="text-[44px] font-bold leading-none">
          {dati?.mesiDisponibili ?? 0}
        </p>
        <p className="mt-2 text-[14px] opacity-90">
          {dati?.mesiInviti ?? 0} dagli inviti · {dati?.mesiBeta ?? 0} dalle segnalazioni
        </p>
        {/* ⚠️ La riga dei mesi usati compare SOLO se ce ne sono. A saldo intero
            direbbe «0 già usati» a tutti, cioè rumore su una schermata che deve
            rispondere a una domanda sola; quando invece ce ne sono, tacerli
            farebbe sembrare il saldo sbagliato. */}
        {(dati?.mesiSpesi ?? 0) > 0 ? (
          <p data-testid="premi-spesi" className="mt-1 text-[14px] opacity-90">
            {dati?.mesiTotali ?? 0} guadagnati in tutto, {dati?.mesiSpesi ?? 0} già
            usati come sconto
          </p>
        ) : null}
      </div>

      {/* ── PORTA UN AMICO ── */}
      <section className="rounded-2xl border bg-card p-5">
        <h2 className="flex items-center gap-2 text-[19px] font-bold text-foreground">
          <Gift className="size-5 text-marchio-testo" /> Porta un amico
        </h2>
        <p className="mt-1 text-[15px] leading-6 text-muted-foreground">
          {/* ⚠️ STORIA DELLA RIGA: l'8/8 Marco tolse «il primo mese a 1 €» e dal
              9/8 la riga diceva che chi usa il codice non riceve niente. Dal
              28/8 (voce 95) la politica e' decisa da Marco e il testo la dice
              per intero: sconto SOLO sull'annuale (2 mesi extra, cioe' il 20%
              della prima fattura), mensile a prezzo pieno, scadenza a un mese
              dall'iscrizione, tetto di 5 amici al mese per codice. Chi invita
              resta come era: 1 mese di Pro per amico che paga, max 12 in tutto
              (tetto sul totale di sempre: `min(12, invitiPaganti)`, nessun
              azzeramento annuale). */}
          Per ogni amico che si abbona con il tuo codice ricevi{" "}
          <strong>{MESI_PER_INVITO} mese di Pro gratis</strong>, fino a{" "}
          {TETTO_MESI_INVITI} mesi in tutto. Il mese arriva quando il tuo amico{" "}
          <strong>paga</strong>, non quando si iscrive. E per il tuo amico: se{" "}
          <strong>sceglie l&apos;annuale</strong> col tuo codice,{" "}
          <strong>2 mesi in più sono gratis</strong> (circa il 20% in meno sulla
          prima fattura). Se sceglie il mensile, paga il prezzo di listino: lo
          sconto vale solo sull&apos;annuale, entro un mese
          dall&apos;iscrizione, e ogni codice può scontare al massimo 5 amici
          al mese.
        </p>

        {dati?.codice ? (
          <div className="mt-4">
            <p className="text-[14px] font-semibold text-foreground">Il tuo codice</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <code
                data-testid="premi-codice"
                className="rounded-lg bg-muted px-4 py-2 text-[20px] font-bold tracking-[0.2em] text-foreground"
              >
                {dati.codice}
              </code>
              <button
                type="button"
                data-testid="premi-copia"
                onClick={() => void copia()}
                className="flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[14px] font-semibold text-foreground hover:border-primary/50"
              >
                {copiato ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
                {copiato ? "Copiato" : "Copia il link"}
              </button>
            </div>
            {invito && (
              <p className="mt-1.5 break-all text-[13px] text-muted-foreground">{invito}</p>
            )}
            <p className="mt-3 text-nota text-foreground" data-testid="premi-conteggio">
              <strong>{dati.invitati}</strong> iscritti col tuo codice ·{" "}
              <strong>{dati.invitatiPaganti}</strong> si sono abbonati
            </p>
          </div>
        ) : (
          <p className="mt-4 rounded-lg bg-amber-500/10 p-3 text-nota text-amber-800">
            Il programma non è ancora attivo su questo account.
          </p>
        )}

        {/* Chi non ha ancora usato un codice può inserirne uno. */}
        {!dati?.haUsatoUnCodice && (
          <div className="mt-5 border-t pt-4">
            <p className="text-[14px] font-semibold text-foreground">
              Ti ha invitato qualcuno?
            </p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              <input
                data-testid="premi-inserisci"
                value={codiceScritto}
                onChange={(e) => setCodiceScritto(e.target.value)}
                placeholder="Il codice del tuo amico"
                maxLength={12}
                className="h-10 min-w-[12rem] flex-1 rounded-lg border px-3 text-[15px] uppercase tracking-widest outline-none focus:border-primary"
              />
              <button
                type="button"
                data-testid="premi-usa"
                disabled={codiceScritto.trim().length < 5}
                onClick={() => void usaCodice()}
                className="rounded-lg bg-primary px-4 py-2 text-nota font-semibold text-primary-foreground disabled:opacity-50"
              >
                Usa il codice
              </button>
            </div>
          </div>
        )}

        {esito && (
          <p data-testid="premi-esito" className="mt-2 text-[14px] text-foreground">
            {esito}
          </p>
        )}
      </section>

      {/* ── BETA TESTER ── */}
      <section className="rounded-2xl border bg-card p-5">
        <h2 className="flex items-center gap-2 text-[19px] font-bold text-foreground">
          <MessageSquareHeart className="size-5 text-marchio-testo" /> Segnalazioni
        </h2>
        {/* ⚠️ QUI C'ERA UN CRITERIO DIVERSO DA QUELLO DEL CONTRATTO (corretto il
            9/8). Diceva «quando ha prodotto una correzione o è entrata nella
            roadmap»: due cose che decidiamo noi, dopo. I Termini invece
            elencano tre condizioni verificabili, e i Termini sono il documento
            che il cliente accetta — se una pagina promette un criterio diverso,
            è la pagina la bugia. Le tre frasi arrivano adesso da un file solo,
            che leggono anche /beta e il pannello. */}
        <p className="mt-1 text-[15px] leading-6 text-muted-foreground">
          Una segnalazione è <strong>accolta</strong> quando soddisfa tutte e tre
          queste condizioni. Sono verificabili: non è un giudizio nostro.
        </p>
        <ul
          data-testid="premi-condizioni"
          className="mt-3 space-y-2 text-[15px] leading-6 text-foreground"
        >
          {CONDIZIONI_SEGNALAZIONE.map((c) => (
            <li key={c.id}>
              <strong>{c.titolo}</strong> — {c.spiega}
            </li>
          ))}
        </ul>

        <div className="mt-4 flex flex-wrap gap-3">
          {SCALA_BETA.map((s) => {
            const preso = (dati?.segnalazioniAccettate ?? 0) >= s.segnalazioni;
            return (
              <div
                key={s.segnalazioni}
                data-testid={`premi-scalino-${s.segnalazioni}`}
                data-preso={preso ? "1" : "0"}
                className={`rounded-xl border-2 px-4 py-3 ${
                  preso ? "border-emerald-500 bg-emerald-500/10" : "border-border"
                }`}
              >
                <p className="text-[15px] font-bold text-foreground">
                  {s.segnalazioni} accettate
                </p>
                <p className="text-[14px] text-muted-foreground">{s.mesi} mesi di Pro</p>
                {preso && (
                  <p className="mt-1 text-[13px] font-semibold text-emerald-700">Preso</p>
                )}
              </div>
            );
          })}
        </div>

        <p className="mt-3 text-nota text-foreground" data-testid="premi-segnalazioni">
          <strong>{dati?.segnalazioniAccettate ?? 0}</strong> segnalazioni accettate
          {dati?.prossimo && (
            <>
              {" "}
              — te ne mancano <strong>{dati.prossimo.mancano}</strong> per arrivare a{" "}
              {dati.prossimo.mesi} mesi
            </>
          )}
        </p>

        {/* ── LE TUE, UNA PER UNA (9/8) ──
            È la promessa dei Termini messa in pratica: «se non accogliamo una
            segnalazione ti diciamo quale delle tre condizioni manca». Prima
            c'era solo il numero qui sopra, e chi ne aveva mandate cinque non
            poteva sapere quali due fossero state contate né perché le altre no
            — cioè la promessa esisteva solo sulla carta del contratto. */}
        {segnalazioni.length > 0 && (
          <ul
            data-testid="premi-mie-segnalazioni"
            className="mt-4 space-y-2 border-t pt-4"
          >
            {segnalazioni.map((s) => {
              const esito = eEsito(s.esito) ? s.esito : "in-attesa";
              const cond = eCondizione(s.condizioneMancante) ? s.condizioneMancante : null;
              return (
                <li
                  key={s.id}
                  data-testid="premi-mia-segnalazione"
                  data-esito={esito}
                  className="text-nota leading-6"
                >
                  <span className="text-muted-foreground tabular-nums">{s.quando}</span>{" "}
                  <span className="text-foreground">«{s.estratto}»</span>
                  <br />
                  <span
                    className={
                      esito === "accolta"
                        ? "font-semibold text-emerald-700"
                        : "text-muted-foreground"
                    }
                  >
                    {frasePerEsito(esito, cond)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
