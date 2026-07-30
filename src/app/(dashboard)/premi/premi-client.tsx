"use client";

// ─────────────────────────────────────────────────────────────────────────────
// PORTA UN AMICO, E I BETA TESTER (30/7 — decisioni di Marco).
//
// ── PERCHÉ UNA PAGINA SOLA PER DUE PROGRAMMI ──
// Sono due modi di guadagnare la stessa cosa — mesi di Pro. Due pagine
// vorrebbero dire due posti dove guardare per sapere «quanto ho», e la
// domanda è una sola.
//
// ── IL NUMERO GRANDE È QUELLO CHE HAI GUADAGNATO ──
// Non quello che potresti. Un programma premi che mette in cima la promessa
// invece del saldo si legge come pubblicità; mettere il saldo lo rende un
// conto, e un conto si controlla.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Gift, MessageSquareHeart } from "lucide-react";

import {
  MESI_PER_INVITO,
  SCALA_BETA,
  TETTO_MESI_INVITI,
} from "@/features/premi/premi";

interface Stato {
  codice: string | null;
  invitati: number;
  invitatiPaganti: number;
  segnalazioniAccettate: number;
  haUsatoUnCodice: boolean;
  mesiInviti: number;
  mesiBeta: number;
  mesiTotali: number;
  prossimo: { mancano: number; mesi: number } | null;
}

export const PremiClient = () => {
  const [dati, setDati] = useState<Stato | null>(null);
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
    return <p className="p-6 text-[15px] text-slate-600">Carico i tuoi premi…</p>;
  }

  return (
    <div className="space-y-6" data-testid="premi">
      <div>
        <h1 className="text-[26px] font-bold tracking-tight text-slate-900">Premi</h1>
        <p className="mt-1 text-[15px] text-slate-600">
          Due modi di guadagnare mesi di Pro: portare qualcuno, o aiutarci a
          migliorare Immaginia.
        </p>
      </div>

      {/* ── IL SALDO, PRIMA DELLA PROMESSA ── */}
      <div className="rounded-2xl border bg-gradient-to-br from-violet-600 to-violet-800 p-6 text-white">
        <p className="text-[15px] opacity-90">Mesi di Pro guadagnati</p>
        <p data-testid="premi-totale" className="text-[44px] font-bold leading-none">
          {dati?.mesiTotali ?? 0}
        </p>
        <p className="mt-2 text-[14px] opacity-90">
          {dati?.mesiInviti ?? 0} dagli inviti · {dati?.mesiBeta ?? 0} dalle segnalazioni
        </p>
      </div>

      {/* ── PORTA UN AMICO ── */}
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="flex items-center gap-2 text-[19px] font-bold text-slate-900">
          <Gift className="size-5 text-violet-600" /> Porta un amico
        </h2>
        <p className="mt-1 text-[15px] leading-6 text-slate-600">
          Per ogni amico che si abbona con il tuo codice ricevi{" "}
          <strong>{MESI_PER_INVITO} mese di Pro gratis</strong>, fino a{" "}
          {TETTO_MESI_INVITI} mesi l&apos;anno. Lui paga <strong>1 € il primo mese</strong>.
          Il premio arriva quando il tuo amico <strong>paga</strong>, non quando si iscrive.
        </p>

        {dati?.codice ? (
          <div className="mt-4">
            <p className="text-[14px] font-semibold text-slate-700">Il tuo codice</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <code
                data-testid="premi-codice"
                className="rounded-lg bg-slate-100 px-4 py-2 text-[20px] font-bold tracking-[0.2em] text-slate-900"
              >
                {dati.codice}
              </code>
              <button
                type="button"
                data-testid="premi-copia"
                onClick={() => void copia()}
                className="flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[14px] font-semibold text-slate-700 hover:border-primary/50"
              >
                {copiato ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
                {copiato ? "Copiato" : "Copia il link"}
              </button>
            </div>
            {invito && (
              <p className="mt-1.5 break-all text-[13px] text-slate-500">{invito}</p>
            )}
            <p className="mt-3 text-[14.5px] text-slate-700" data-testid="premi-conteggio">
              <strong>{dati.invitati}</strong> iscritti col tuo codice ·{" "}
              <strong>{dati.invitatiPaganti}</strong> si sono abbonati
            </p>
          </div>
        ) : (
          <p className="mt-4 rounded-lg bg-amber-50 p-3 text-[14.5px] text-amber-800">
            Il programma non è ancora attivo su questo account.
          </p>
        )}

        {/* Chi non ha ancora usato un codice può inserirne uno. */}
        {!dati?.haUsatoUnCodice && (
          <div className="mt-5 border-t pt-4">
            <p className="text-[14px] font-semibold text-slate-700">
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
                className="rounded-lg bg-primary px-4 py-2 text-[14.5px] font-semibold text-white disabled:opacity-50"
              >
                Usa il codice
              </button>
            </div>
          </div>
        )}

        {esito && (
          <p data-testid="premi-esito" className="mt-2 text-[14px] text-slate-700">
            {esito}
          </p>
        )}
      </section>

      {/* ── BETA TESTER ── */}
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="flex items-center gap-2 text-[19px] font-bold text-slate-900">
          <MessageSquareHeart className="size-5 text-violet-600" /> Segnalazioni
        </h2>
        <p className="mt-1 text-[15px] leading-6 text-slate-600">
          Una segnalazione conta come <strong>accettata</strong> quando ha
          prodotto una correzione o è entrata nella roadmap. Non basta dire
          «bello»: serve dire cosa non funziona, e come.
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          {SCALA_BETA.map((s) => {
            const preso = (dati?.segnalazioniAccettate ?? 0) >= s.segnalazioni;
            return (
              <div
                key={s.segnalazioni}
                data-testid={`premi-scalino-${s.segnalazioni}`}
                data-preso={preso ? "1" : "0"}
                className={`rounded-xl border-2 px-4 py-3 ${
                  preso ? "border-emerald-500 bg-emerald-50" : "border-slate-200"
                }`}
              >
                <p className="text-[15px] font-bold text-slate-900">
                  {s.segnalazioni} accettate
                </p>
                <p className="text-[14px] text-slate-600">{s.mesi} mesi di Pro</p>
                {preso && (
                  <p className="mt-1 text-[13px] font-semibold text-emerald-700">Preso</p>
                )}
              </div>
            );
          })}
        </div>

        <p className="mt-3 text-[14.5px] text-slate-700" data-testid="premi-segnalazioni">
          <strong>{dati?.segnalazioniAccettate ?? 0}</strong> segnalazioni accettate
          {dati?.prossimo && (
            <>
              {" "}
              — te ne mancano <strong>{dati.prossimo.mancano}</strong> per arrivare a{" "}
              {dati.prossimo.mesi} mesi
            </>
          )}
        </p>
      </section>
    </div>
  );
};
