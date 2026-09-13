"use client";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 151 — IL LATO CLIENT DEL LIBRO COLLABORATIVO (sondaggio, tappa A).
//
// Il ciclo è minimo e onesto: ogni SONDAGGIO legge lo stato fuso dal server
// (che è l'unico posto dove si fonde), ogni SCRITTURA spedisce un'operazione
// con l'orologio logico locale e rilegge subito. Nessuno stato locale che
// possa divergere: il pannello mostra SEMPRE quello che il server ha fuso.
//
// ⚠️ Intervallo dichiarato: 2500 ms. È il centro del "sondaggio ogni 2-3
// secondi (tappa A)" che `progetto-collaborativo.ts` già descrive: abbastanza
// vivo per scrivere in più persone, abbastanza lento da non martellare la
// rotta (24 richieste/minuto per sessione aperta, GET di un JSON piccolo).
// Quando la voce 134 deciderà il trasporto vero, questo ciclo di polling si
// sostituisce con il canale spingendo gli stessi eventi: il nucleo non cambia.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useRef, useState } from "react";

import type { RuoloLibro } from "@/features/editor/utils/libro-collaborativo";
import { puoScrivere } from "@/features/editor/utils/libro-collaborativo";
import { useI18n } from "@/lib/i18n";

const INTERVALLO_SONDAGGIO_MS = 2500;

interface VistaFusa {
  libro: string;
  operazioni: readonly {
    id: string;
    autore: string;
    clock: number;
    pagina: string;
    campo: string;
    valore: string | readonly string[];
  }[];
  pagine: Readonly<
    Record<string, Record<"titolo" | "testo" | "immagini", { valore: unknown; autore: string; clock: number }>>
  >;
}

export function PannelloLibroCollaborativo({
  libroId,
  pagina,
  autore,
  ruolo = "lettore",
}: {
  libroId: string;
  pagina: string;
  autore: string;
  ruolo?: RuoloLibro;
}) {
  const { t } = useI18n();
  const [fusa, setFusa] = useState<VistaFusa | null>(null);
  const [titolo, setTitolo] = useState("");
  const [testo, setTesto] = useState("");
  const clockRef = useRef(0);
  const inVoloRef = useRef(false);
  const [messaggio, setMessaggio] = useState("");
  // 367/285 — UN SOLO passo di Annulla per operazione CONFERMATA: non è uno
  // stack, è la memoria del valore che c'era PRIMA dell'ultima scrittura che
  // il server ha accettato. Usato una volta, sparisce; alla scrittura dopo,
  // ri-arma.
  const primaRef = useRef<{ campo: "titolo" | "testo"; valore: string } | null>(null);
  const [annullabile, setAnnullabile] = useState(false);

  const sondaggio = useCallback(async () => {
    if (inVoloRef.current) return;
    inVoloRef.current = true;
    try {
      const risposta = await fetch(`/api/libro-collaborativo/${encodeURIComponent(libroId)}`, {
        cache: "no-store",
      });
      if (!risposta.ok) return;
      const stato = (await risposta.json()) as VistaFusa;
      setFusa(stato);
      const pag = stato.pagine[pagina];
      if (pag) {
        setTitolo(String(pag.titolo?.valore ?? ""));
        setTesto(String(pag.testo?.valore ?? ""));
      }
    } catch {
      // il sondaggio fallito riparte al giro dopo: un filo caduto non è un errore da urlare
    } finally {
      inVoloRef.current = false;
    }
  }, [libroId, pagina]);

  useEffect(() => {
    void sondaggio();
    // Il passo si accorcia SOLO in sviluppo/E2E — stesso cancello e stesso
    // gancio (`__SONDAGGIO_MS__`) del motore di presenza in editor.tsx: le
    // prove non aspettano 2,5 s a giro, la produzione non cambia.
    const gancio = (window as unknown as { __SONDAGGIO_MS__?: unknown }).__SONDAGGIO_MS__;
    const passo =
      (process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_E2E === "true") &&
      typeof gancio === "number"
        ? gancio
        : INTERVALLO_SONDAGGIO_MS;
    const timer = setInterval(() => void sondaggio(), passo);
    return () => clearInterval(timer);
  }, [sondaggio]);

  /** La scrittura nuda: spedisci, rileggi, di' se il server l'ha accettata. */
  const spedisci = async (campo: "titolo" | "testo", valore: string) => {
    if (!puoScrivere(ruolo, campo)) {
      setMessaggio(t("libro.nonPuoiScrivere"));
      return false;
    }
    clockRef.current += 1;
    const risposta = await fetch(`/api/libro-collaborativo/${encodeURIComponent(libroId)}/operazioni`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        operazioni: [
          {
            id: `${autore}-${clockRef.current}-${campo}-${Date.now()}`,
            autore,
            clock: clockRef.current,
            pagina,
            campo,
            valore,
          },
        ],
        // i ruoli veri arriveranno col trasporto della voce 134: qui la mappa
        // è esplicita e dichiarata nel corpo della richiesta
        ruoli: { [autore]: ruolo },
      }),
    });
    await sondaggio();
    return risposta.ok;
  };

  const scrivi = async (campo: "titolo" | "testo", valore: string) => {
    // il valore da riportare indietro con Annulla è quello che il server
    // aveva all'ultimo sondaggio, non quello che lo stato locale ricorda
    const prima = String(fusa?.pagine[pagina]?.[campo]?.valore ?? "");
    // il valore già fuso non si riscrive: l'uscita dal campo (anche il clic
    // sul bottone Annulla stesso) non diventa un'operazione e non ri-arma
    // il passo — un solo Annulla per operazione confermata
    if (prima === valore) return;
    const confermata = await spedisci(campo, valore);
    if (confermata) {
      primaRef.current = { campo, valore: prima };
      setAnnullabile(true);
    }
  };

  const annulla = async () => {
    const passo = primaRef.current;
    if (!passo) return;
    primaRef.current = null;
    setAnnullabile(false);
    if (passo.campo === "titolo") setTitolo(passo.valore);
    else setTesto(passo.valore);
    // il rimpiazzo NON ri-arma Annulla: un passo per operazione confermata
    await spedisci(passo.campo, passo.valore);
  };

  const puoTesti = puoScrivere(ruolo, "titolo");

  return (
    <div className="space-y-3 rounded-2xl border p-4" data-testid="pannello-libro-collaborativo">
      <p className="text-sm font-black">
        {t("libro.titolo")} · {libroId} · {t("libro.ruolo")}: {ruolo}
      </p>
      <div>
        <label className="text-xs font-bold" htmlFor="libro-titolo">
          {t("libro.titoloPagina")}
        </label>
        <input
          id="libro-titolo"
          className="w-full rounded-xl border px-3 py-2 text-sm"
          data-testid="libro-titolo"
          value={titolo}
          disabled={!puoTesti}
          onChange={(e) => setTitolo(e.target.value)}
          onBlur={() => void scrivi("titolo", titolo)}
        />
      </div>
      <div>
        <label className="text-xs font-bold" htmlFor="libro-testo">
          {t("libro.testoPagina")}
        </label>
        <textarea
          id="libro-testo"
          className="min-h-24 w-full rounded-xl border px-3 py-2 text-sm"
          data-testid="libro-testo"
          value={testo}
          disabled={!puoScrivere(ruolo, "testo")}
          onChange={(e) => setTesto(e.target.value)}
          onBlur={() => void scrivi("testo", testo)}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        {t("libro.operazioni")}: {fusa?.operazioni.length ?? 0} · {t("libro.sondaggio")}: 2,5s
      </p>
      {/* 367/285: la nota EFFIMERA della tappa A, sempre visibile — chi scrive
          deve sapere che lo stato vive in memoria, non nel database. */}
      <p className="text-xs italic text-muted-foreground" data-testid="libro-effimera">
        {t("libro.effimera")}
      </p>
      {annullabile ? (
        <button
          type="button"
          className="text-left text-xs font-bold text-primary underline underline-offset-2"
          data-testid="libro-annulla"
          onClick={() => void annulla()}
        >
          {t("libro.annulla")}
        </button>
      ) : null}
      {messaggio ? (
        <p className="text-xs text-destructive" data-testid="libro-messaggio">
          {messaggio}
        </p>
      ) : null}
    </div>
  );
}
