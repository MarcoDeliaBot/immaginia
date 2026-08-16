"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LE RICHIESTE VOTABILI (2/8, voce 8).
//
// ── PERCHÉ È UN COMPONENTE CLIENT DENTRO UNA PAGINA SERVER ──
// La roadmap è statica e in cache (60s): giusto, è una pagina di marketing. Ma
// «l'ho votata io» dipende da CHI guarda, e mettere quel dato in una pagina in
// cache vorrebbe dire mostrare a una persona il voto di un'altra. Quindi
// l'elenco arriva dal client, a sessione già nota.
//
// ── ⚠️ IL PULSANTE È OTTIMISTICO, MA TORNA INDIETRO ──
// Il numero si muove subito, perché un contatore che aspetta la rete sembra
// rotto. Se il server rifiuta si rimette **com'era**: un voto che sullo schermo
// c'è e nel database no è la bugia più facile da fare qui, e non darebbe nessun
// errore a nessuno.
//
// ── COSA NON C'È ──
// Nessun elenco di chi ha votato, e nessun «X persone come te»: esce il titolo,
// lo stato e un numero. Un elenco di chi ha votato cosa è un profilo di
// opinioni.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useState } from "react";
import { ChevronUp, Loader } from "lucide-react";

import { siPuoVotare, type RichiestaRoadmap, type StatoRichiesta } from "@/lib/roadmap-voti";

const BADGE: Record<StatoRichiesta, { label: string; className: string }> = {
  proposto: { label: "Proposto", className: "border-rm-corso-bordo bg-rm-corso-fondo text-rm-corso" },
  "in-arrivo": { label: "In arrivo", className: "border-rm-nota-bordo bg-rm-nota-fondo text-rm-nota" },
  fatto: { label: "Fatto", className: "border-rm-ok-bordo bg-rm-ok-fondo text-rm-ok-2" },
};

export const RichiesteVotabili = () => {
  const [richieste, setRichieste] = useState<RichiestaRoadmap[] | null>(null);
  const [occupata, setOccupata] = useState<string | null>(null);
  const [messaggio, setMessaggio] = useState("");

  const carica = useCallback(async () => {
    try {
      const r = await fetch("/api/roadmap");
      const body = r.ok ? await r.json() : {};
      setRichieste(Array.isArray(body?.data) ? body.data : []);
    } catch {
      setRichieste([]);
    }
  }, []);

  useEffect(() => {
    void carica();
  }, [carica]);

  const vota = async (richiesta: RichiestaRoadmap) => {
    const voglio = !richiesta.votata;
    const prima = richieste;
    setOccupata(richiesta.id);
    setMessaggio("");
    // Ottimistico: il numero si muove adesso.
    setRichieste((elenco) =>
      (elenco ?? []).map((r) =>
        r.id === richiesta.id
          ? { ...r, votata: voglio, voti: r.voti + (voglio ? 1 : -1) }
          : r,
      ),
    );
    try {
      const r = await fetch(`/api/roadmap/${encodeURIComponent(richiesta.id)}/voto`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voto: voglio }),
      });
      const body = await r.json().catch(() => ({}));
      if (!r.ok) {
        // Si rimette com'era: un voto che c'è sullo schermo e non nel database
        // non darebbe nessun errore a nessuno.
        setRichieste(prima);
        setMessaggio(
          body?.error === "serve-accesso" || r.status === 401
            ? "Per votare serve un account: entra e riprova."
            : body?.error === "gia-fatto"
              ? "Questa è già arrivata: non c'è più niente da votare."
              : "Non è stato possibile registrare il voto. Riprova.",
        );
        return;
      }
      // Il numero vero viene dal server: l'ottimismo era una previsione.
      setRichieste((elenco) =>
        (elenco ?? []).map((r) =>
          r.id === richiesta.id
            ? { ...r, voti: body?.data?.voti ?? r.voti, votata: Boolean(body?.data?.votata) }
            : r,
        ),
      );
    } catch {
      setRichieste(prima);
      setMessaggio("Errore di rete: riprova.");
    } finally {
      setOccupata(null);
    }
  };

  if (richieste === null) {
    return (
      <p className="mt-8 flex items-center gap-2 text-[16px] text-rm-muted">
        <Loader className="size-4 animate-spin" aria-hidden="true" />
        Carico le richieste…
      </p>
    );
  }

  if (richieste.length === 0) {
    return (
      <p className="mt-8 rounded-2xl border border-dashed border-rm-bordo-2 bg-rm-superficie-2 p-6 text-[16px] leading-7 text-rm-muted">
        Ancora nessuna richiesta approvata da mostrare. Inviaci un ticket con il
        tuo suggerimento: quelli che promuoviamo compariranno qui.
      </p>
    );
  }

  return (
    <>
      {messaggio && (
        <p
          data-testid="roadmap-voto-messaggio"
          className="mt-6 rounded-xl border border-rm-nota-bordo bg-rm-nota-fondo-medio px-4 py-3 text-[15px] text-rm-nota-2"
        >
          {messaggio}
        </p>
      )}
      <ul data-testid="roadmap-richieste" className="mt-8 grid gap-3 md:grid-cols-2">
        {richieste.map((r) => {
          const badge = BADGE[r.stato] ?? BADGE.proposto;
          const votabile = siPuoVotare(r.stato);
          return (
            <li
              key={r.id}
              data-testid={`roadmap-richiesta-${r.id}`}
              className="flex items-start gap-3 rounded-2xl border border-rm-bordo bg-rm-superficie p-5"
            >
              <button
                type="button"
                data-testid={`roadmap-voto-${r.id}`}
                disabled={!votabile || occupata === r.id}
                aria-pressed={r.votata}
                aria-label={
                  votabile
                    ? `${r.votata ? "Togli il voto a" : "Vota"} «${r.titolo}» · ${r.voti} voti`
                    : `«${r.titolo}» è già arrivata`
                }
                onClick={() => void vota(r)}
                className={`flex min-h-16 w-14 shrink-0 flex-col items-center justify-center rounded-xl border transition ${
                  r.votata
                    ? "border-rm-corso-bordo-forte bg-rm-corso-pieno-tenue text-rm-corso-scelto"
                    : "border-rm-bordo-2 bg-rm-superficie-2 text-rm-fg-3 hover:border-rm-bordo-forte hover:bg-rm-superficie-3"
                } disabled:cursor-not-allowed disabled:opacity-45`}
              >
                <ChevronUp className="size-4" aria-hidden="true" />
                <span className="text-[15px] font-bold tabular-nums">{r.voti}</span>
              </button>
              <span className="min-w-0 flex-1 text-[16px] leading-7 text-rm-fg-2">
                {r.titolo}
              </span>
              <span
                className={`shrink-0 rounded-full border px-3 py-1 text-[13px] font-bold ${badge.className}`}
              >
                {badge.label}
              </span>
            </li>
          );
        })}
      </ul>
      {/* ⚠️ La riga che impedisce un fraintendimento: il voto ORDINA, non
          promuove. Senza, chi vota si aspetta che a cento voti la cosa venga
          fatta — cioè un impegno preso da un contatore. */}
      <p className="mt-5 text-[15px] leading-7 text-rm-muted">
        I voti servono a capire <b>cosa vi interessa di più</b>, e ordinano
        questa lista. Non fanno partire il lavoro da soli: cosa entra in
        produzione lo decidiamo noi, e qui trovate scritto quando succede.
      </p>
    </>
  );
};
