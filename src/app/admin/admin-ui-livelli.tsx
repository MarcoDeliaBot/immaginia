"use client";

// ─────────────────────────────────────────────────────────────────────────────
// I LIVELLI SOPRA LA PAGINA (fase 3, 8/8) — cassetto, dialogo, avvisi
//
// ── LA MESSA A FUOCO TORNA DA DOVE È PARTITA ──
// Aprendo un livello il cursore ci entra dentro; chiudendolo torna al comando
// che l'ha aperto. Senza, chi naviga da tastiera riparte dall'inizio del
// documento ogni volta — e su una pagina lunga come questa vuol dire ricominciare.
//
// ⚠️ CONFINE DICHIARATO: qui NON c'è una gabbia della messa a fuoco (il Tab non
// è costretto a girare dentro il livello). Farla bene vuol dire gestire i nodi
// raggiungibili, i portali e i cambi di contenuto: è un lavoro suo, e scriverla
// male è peggio che non averla, perché nasconde il problema alla prova
// successiva. Quello che c'è — Esc, messa a fuoco all'apertura, ritorno alla
// chiusura, tendina cliccabile — è verificato e basta a usarli.
//
// ⚠️ IL DIALOGO NON HA UN PULSANTE PRIMARIO PIENO PER LE AZIONI DISTRUTTIVE.
// «Elimina» è `adm-btn-guasto`, non `adm-btn-primario`: l'unico riempimento
// pieno della schermata resta l'azione che si vuole incoraggiare, e cancellare
// non lo è mai.
// ─────────────────────────────────────────────────────────────────────────────
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

// ── CASSETTO ─────────────────────────────────────────────────────────────────

export const Cassetto = ({
  aperto,
  onChiudi,
  titolo,
  sottotitolo,
  piede,
  children,
}: {
  aperto: boolean;
  onChiudi: () => void;
  titolo: React.ReactNode;
  sottotitolo?: React.ReactNode;
  piede?: React.ReactNode;
  children: React.ReactNode;
}) => {
  const pannello = useRef<HTMLDivElement | null>(null);
  const tornaA = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (aperto) {
      tornaA.current = document.activeElement as HTMLElement;
      pannello.current?.focus();
    } else {
      tornaA.current?.focus?.();
      tornaA.current = null;
    }
  }, [aperto]);

  useEffect(() => {
    if (!aperto) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onChiudi();
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [aperto, onChiudi]);

  if (!aperto) return null;
  return (
    <>
      <div className="adm-tendina adm-tendina-aperta" onClick={onChiudi} aria-hidden="true" />
      <div
        ref={pannello}
        tabIndex={-1}
        className="adm-cassetto"
        role="dialog"
        aria-modal="true"
        aria-label={typeof titolo === "string" ? titolo : "Dettaglio"}
        data-testid="adm-cassetto"
      >
        <div className="adm-cassetto-testa">
          <div className="adm-cassetto-titolo">
            <b>{titolo}</b>
            {sottotitolo && <span className="adm-meta">{sottotitolo}</span>}
          </div>
          <button
            type="button"
            className="adm-icon-btn"
            aria-label="Chiudi il dettaglio"
            data-testid="adm-cassetto-chiudi"
            onClick={onChiudi}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <div className="adm-cassetto-corpo">{children}</div>
        {piede && <div className="adm-cassetto-piede">{piede}</div>}
      </div>
    </>
  );
};

/** Le coppie nome/valore del cassetto. Una `<dl>` vera, non due colonne di
 *  `<div>`: il legame fra etichetta e valore lo deve sentire anche chi non
 *  vede l'allineamento. */
export const Coppie = ({ dati }: { dati: { nome: string; valore: React.ReactNode }[] }) => (
  <dl className="adm-coppie">
    {dati.map((d) => (
      <div key={d.nome}>
        <dt>{d.nome}</dt>
        <dd>{d.valore}</dd>
      </div>
    ))}
  </dl>
);

// ── DIALOGO DI CONFERMA ──────────────────────────────────────────────────────

export const Dialogo = ({
  aperto,
  titolo,
  testo,
  conferma = "Conferma",
  distruttivo = false,
  onConferma,
  onAnnulla,
  inCorso = false,
}: {
  aperto: boolean;
  titolo: string;
  testo: React.ReactNode;
  conferma?: string;
  distruttivo?: boolean;
  onConferma: () => void;
  onAnnulla: () => void;
  inCorso?: boolean;
}) => {
  const pannello = useRef<HTMLDivElement | null>(null);
  const tornaA = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (aperto) {
      tornaA.current = document.activeElement as HTMLElement;
      pannello.current?.focus();
    } else {
      tornaA.current?.focus?.();
      tornaA.current = null;
    }
  }, [aperto]);

  useEffect(() => {
    if (!aperto) return;
    const esc = (e: KeyboardEvent) => {
      // Esc annulla, mai conferma: la via d'uscita rapida non deve poter
      // eseguire l'azione da cui si sta scappando.
      if (e.key === "Escape") onAnnulla();
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [aperto, onAnnulla]);

  if (!aperto) return null;
  return (
    <>
      <div className="adm-tendina adm-tendina-aperta" onClick={onAnnulla} aria-hidden="true" />
      <div
        ref={pannello}
        tabIndex={-1}
        className="adm-dialogo"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="adm-dialogo-titolo"
        data-testid="adm-dialogo"
      >
        <h3 id="adm-dialogo-titolo">{titolo}</h3>
        <p>{testo}</p>
        <div className="adm-dialogo-comandi">
          <button
            type="button"
            className="adm-btn adm-btn-secondario"
            data-testid="adm-dialogo-annulla"
            onClick={onAnnulla}
          >
            Annulla
          </button>
          <button
            type="button"
            className={`adm-btn ${distruttivo ? "adm-btn-guasto" : "adm-btn-primario"}`}
            data-testid="adm-dialogo-conferma"
            disabled={inCorso}
            aria-busy={inCorso}
            onClick={onConferma}
          >
            {inCorso ? "Un momento…" : conferma}
          </button>
        </div>
      </div>
    </>
  );
};

// ── AVVISI (le strisce che compaiono in basso) ───────────────────────────────

interface Avviso {
  id: number;
  testo: string;
  tono: "neutro" | "ok" | "guasto";
}
interface ApiAvvisi {
  mostra: (testo: string, tono?: Avviso["tono"]) => void;
}

const ContestoAvvisi = createContext<ApiAvvisi | null>(null);

/** Fuori dal fornitore non esplode: restituisce un'API che non fa niente. Un
 *  componente riusabile non deve poter rompere la pagina che lo ospita solo
 *  perché qualcuno ha dimenticato di avvolgerla. */
export const useAvvisi = (): ApiAvvisi =>
  useContext(ContestoAvvisi) ?? { mostra: () => {} };

export const FornitoreAvvisi = ({ children }: { children: React.ReactNode }) => {
  const [lista, setLista] = useState<Avviso[]>([]);
  const prossimo = useRef(1);

  const mostra = useCallback((testo: string, tono: Avviso["tono"] = "neutro") => {
    const id = prossimo.current++;
    setLista((l) => [...l, { id, testo, tono }]);
    // Spariscono da sole: un avviso di conferma che resta lì è un comando in
    // più da chiudere per una cosa che è andata bene.
    setTimeout(() => setLista((l) => l.filter((a) => a.id !== id)), 3600);
  }, []);

  return (
    <ContestoAvvisi.Provider value={{ mostra }}>
      {children}
      {/* `aria-live="polite"`: la conferma si sente, ma non interrompe quello
        * che si sta facendo. `assertive` sarebbe giusto solo per un guasto che
        * blocca, e qui non ce ne sono. */}
      <div className="adm-avvisi" aria-live="polite" data-testid="adm-avvisi">
        {lista.map((a) => (
          <div key={a.id} className={`adm-avviso adm-tono-${a.tono}`} data-testid="adm-avviso">
            {a.testo}
          </div>
        ))}
      </div>
    </ContestoAvvisi.Provider>
  );
};
