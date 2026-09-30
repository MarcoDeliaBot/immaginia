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
  // 452: il flag del verdetto — solo il proprietario vede il gesto d'invito
  proprietario?: boolean;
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

interface InvitoVista {
  userId: string;
  invitatoDa: string;
  creatoIl: string;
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
  // 452 — il gesto dell'invito: il proprietario invita per handle o email,
  // vede la lista e revoca. Solo utenti esistenti: il server non trova
  // l'utente → errore, niente email esterne.
  const [proprietario, setProprietario] = useState(false);
  const [invitati, setInvitati] = useState<InvitoVista[]>([]);
  const [chiInvito, setChiInvito] = useState("");
  const [erroreInvito, setErroreInvito] = useState("");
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
      setProprietario(Boolean(stato.proprietario));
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

  // ── 452 — IL GESTO DELL'INVITO (solo per il proprietario) ──
  // La lista si ricarica quando arriva il flag dal sondaggio, dopo un invito
  // e dopo una revoca: niente stato locale che possa divergere, mostra SEMPRE
  // quello che il server ha in riga.
  const caricaInviti = useCallback(async () => {
    if (!proprietario) return;
    try {
      const risposta = await fetch(`/api/libro-collaborativo/${encodeURIComponent(libroId)}/inviti`, {
        cache: "no-store",
      });
      if (!risposta.ok) return;
      const dato = (await risposta.json()) as { invitati: InvitoVista[] };
      setInvitati(dato.invitati);
    } catch {
      // il filo caduto riparte al prossimo giro, come il sondaggio
    }
  }, [libroId, proprietario]);

  useEffect(() => {
    void caricaInviti();
  }, [caricaInviti]);

  const invitaOra = async () => {
    const chi = chiInvito.trim();
    if (!chi) return;
    setErroreInvito("");
    try {
      const risposta = await fetch(`/api/libro-collaborativo/${encodeURIComponent(libroId)}/inviti`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invito: chi }),
      });
      if (!risposta.ok) {
        setErroreInvito(t("libro.erroreInvito"));
        return;
      }
      setChiInvito("");
      const dato = (await risposta.json()) as { invitati: InvitoVista[] };
      setInvitati(dato.invitati);
    } catch {
      setErroreInvito(t("libro.erroreInvito"));
    }
  };

  const revocaOra = async (utente: string) => {
    setErroreInvito("");
    try {
      const risposta = await fetch(
        `/api/libro-collaborativo/${encodeURIComponent(libroId)}/inviti/${encodeURIComponent(utente)}`,
        { method: "DELETE" },
      );
      if (!risposta.ok) {
        setErroreInvito(t("libro.erroreInvito"));
        return;
      }
      const dato = (await risposta.json()) as { invitati: InvitoVista[] };
      setInvitati(dato.invitati);
    } catch {
      setErroreInvito(t("libro.erroreInvito"));
    }
  };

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
        // postilla 452: niente mappa `ruoli` nel corpo — il modello è binario
        // (dentro/fuori) e lo decide il server col suo unico verdetto;
        // l'autore è il nostro id di sessione, il server lo verifica (403
        // se non coincide)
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
      {/* 391: la tappa B persiste — la nota cambia segno: le modifiche
          sopravvivono al riavvio, lo stato sta in una riga del database. */}
      <p className="text-xs italic text-muted-foreground" data-testid="libro-nota">
        {t("libro.persistente")}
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
      {proprietario ? (
        <div className="space-y-2 rounded-xl border p-3" data-testid="libro-invitati">
          <p className="text-xs font-bold">{t("libro.invitati")}</p>
          <div className="flex gap-2">
            <input
              className="w-full rounded-xl border px-3 py-2 text-sm"
              data-testid="libro-invito-input"
              placeholder={t("libro.invitoPlaceholder")}
              value={chiInvito}
              onChange={(e) => setChiInvito(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void invitaOra();
              }}
            />
            <button
              type="button"
              className="rounded-xl bg-primary px-3 py-2 text-xs font-black text-primary-foreground"
              data-testid="libro-invita"
              onClick={() => void invitaOra()}
            >
              {t("libro.invita")}
            </button>
          </div>
          {invitati.map((invito) => (
            <div key={invito.userId} className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate">{invito.userId}</span>
              <button
                type="button"
                className="font-bold text-destructive underline underline-offset-2"
                data-testid="libro-revoca"
                onClick={() => void revocaOra(invito.userId)}
              >
                {t("libro.revoca")}
              </button>
            </div>
          ))}
          {erroreInvito ? (
            <p className="text-xs text-destructive" data-testid="libro-errore-invito">
              {erroreInvito}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
