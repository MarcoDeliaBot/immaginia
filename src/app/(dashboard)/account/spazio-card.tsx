"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LO SPAZIO, E L'INTERRUTTORE DELLA COMPRESSIONE (31/7).
//
// ── PERCHÉ SI MOSTRA ANCHE QUANDO È VUOTO ──
// Un limite che si scopre il giorno in cui si incontra è un limite che fa
// arrabbiare. Scritto da subito, con la barra a zero, è un'informazione: si sa
// quanto c'è, e quando comincia a finire non è una sorpresa.
//
// ── L'INTERRUTTORE È SOLO PER CHI PAGA, E DICE COSA COSTA ──
// Spegnere la compressione è una scelta legittima — una stampa grande, un
// ritocco — ma consuma quindici volte lo spazio. Dirlo accanto all'interruttore
// è la differenza fra una scelta e una trappola.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useState } from "react";

import { CHIAVE_COMPRESSIONE } from "@/features/storage/carica";
import { pesoLeggibile } from "@/features/storage/quota";

interface Stato {
  usato: number;
  /** Byte impegnati da scritture in corso: occupano ma non si cancellano. */
  impegnati?: number;
  totale: number;
  perc: number;
  quasiPieno: boolean;
  pieno: boolean;
  pro: boolean;
}

export const SpazioCard = () => {
  const [dati, setDati] = useState<Stato | null>(null);
  // Si legge in un effetto e mai durante il disegno: `localStorage` non esiste
  // sul server, ed è il difetto #418 — pagato tre volte in un giorno.
  const [comprimi, setComprimi] = useState(true);

  useEffect(() => {
    try {
      setComprimi(localStorage.getItem(CHIAVE_COMPRESSIONE) !== "0");
    } catch {}
  }, []);

  const carica = useCallback(async () => {
    try {
      const r = await fetch("/api/spazio");
      const b = r.ok ? await r.json() : null;
      setDati(b?.data ?? null);
    } catch {
      setDati(null);
    }
  }, []);
  useEffect(() => {
    void carica();
  }, [carica]);

  if (!dati) return null;

  return (
    <section className="rounded-2xl border bg-card p-5" data-testid="spazio-card">
      <h2 className="text-[19px] font-bold text-foreground">Spazio</h2>
      <p className="mt-1 text-[15px] text-muted-foreground" data-testid="spazio-testo">
        Stai usando <strong>{pesoLeggibile(dati.usato)}</strong> di{" "}
        {pesoLeggibile(dati.totale)}.
      </p>
      {/* ⚠️ La parte IMPEGNATA si dice solo quando c'e' (9/8). Sono byte di
          scritture in corso: il tetto li conta, ma NON si possono cancellare
          per fare posto. Senza questa riga il numero sopra e un rifiuto
          «hai finito lo spazio» si contraddicevano, e non c'era modo di
          capire perche'. */}
      {typeof dati.impegnati === "number" && dati.impegnati > 0 && (
        <p className="mt-1 text-[14px] leading-6 text-muted-foreground" data-testid="spazio-impegnati">
          Di questi, <strong>{pesoLeggibile(dati.impegnati)}</strong> sono
          caricamenti ancora in corso: si liberano da soli, e non si possono
          cancellare.
        </p>
      )}

      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-border">
        <div
          data-testid="spazio-barra"
          data-perc={String(dati.perc)}
          className={`h-full rounded-full transition-all ${
            dati.pieno ? "bg-red-500" : dati.quasiPieno ? "bg-amber-500" : "bg-emerald-500"
          }`}
          style={{ width: `${Math.max(2, dati.perc)}%` }}
        />
      </div>

      {dati.quasiPieno && (
        <p data-testid="spazio-avviso" className="mt-2 text-[14px] font-semibold text-amber-700">
          {dati.pieno
            ? "Lo spazio è finito: cancella qualche progetto o passa a Pro."
            : "Lo spazio sta finendo."}
        </p>
      )}

      <div className="mt-5 border-t pt-4">
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            data-testid="spazio-comprimi"
            checked={comprimi}
            disabled={!dati.pro}
            onChange={(e) => {
              setComprimi(e.target.checked);
              try {
                localStorage.setItem(CHIAVE_COMPRESSIONE, e.target.checked ? "1" : "0");
              } catch {}
            }}
            className="mt-1 size-4 accent-violet-600 disabled:opacity-50"
          />
          <span>
            <span className="block text-[15px] font-semibold text-foreground">
              Alleggerisci le immagini che carico
            </span>
            <span className="block text-[14px] leading-6 text-muted-foreground">
              Una foto da telefono passa da circa 12 MB a 800 kB, e in un
              volantino non si vede la differenza.{" "}
              {dati.pro ? (
                <>Spegnendola carichi gli originali, e occupano <strong>quindici volte</strong> lo spazio.</>
              ) : (
                <>Con il Pro puoi spegnerla e caricare gli originali.</>
              )}
            </span>
          </span>
        </label>
      </div>
    </section>
  );
};
