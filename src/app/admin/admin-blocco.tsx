"use client";

// ─────────────────────────────────────────────────────────────────────────────
// UN BLOCCO CHE SI APRE (28/7) — Marco: «mi pulisci la pagina dalle cose che
// non servono?».
//
// Il pannello di amministrazione è una colonna unica di dodici sezioni, tutte
// aperte, tutte lunghe. Il risultato l'abbiamo visto oggi: il pulsante che
// serviva **c'era**, montato senza condizioni, e non si trovava lo stesso.
// Una cosa che esiste ma non si trova, per chi la cerca non esiste.
//
// ── PERCHÉ CHIUSE E NON ELIMINATE ──
// Nessuna di quelle sezioni è inutile: sono rare. La migrazione si lancia
// dopo un rilascio, la bonifica una volta, la diagnostica quando qualcosa non
// va. «Non serve adesso» e «non serve» sono cose diverse, e cancellare le
// seconde per risolvere le prime è il modo di perdere uno strumento il giorno
// in cui serve.
//
// Chiuse per difetto, con il titolo sempre leggibile: la pagina diventa un
// indice, e chi cerca qualcosa la trova senza scorrere venti schermate.
//
// ── IL CONFINE (2/8, Marco: «la pagina admin è troppo disordinata») ──
// Estendendo i blocchi a TUTTE le sezioni — template, feedback, segnalazioni,
// attività — la richiusura smette di essere gratis. Finché a chiudersi erano
// migrazione e diagnostica, dietro il titolo c'era uno strumento: chiuso o
// aperto, non cambiava niente finché non lo cercavi. Dietro «Commenti
// segnalati» c'è invece una **coda**, e tre segnalazioni che aspettano non
// possono sparire perché ho deciso io che la sezione è rara.
//
// Quindi la regola, e vale per ogni blocco nuovo:
//
//   **chiudere nasconde il contenuto, mai il numero.**
//
// Il conteggio vive nel titolo, cioè nella parte che si vede sempre. Un blocco
// con una coda dentro e nessun `conteggio` è un difetto, non una scelta di
// stile: significa che per sapere se c'è del lavoro devi aprire dodici blocchi
// — esattamente il problema che i blocchi dovevano risolvere.
//
// Il corollario è che «aperto o chiuso» si decide sulla **frequenza**, non
// sulla lunghezza: i cinque contatori restano fuori da qui perché si guardano
// ogni volta, non perché sono corti.
//
// ── E IL TELEFONO ──
// Il titolo è la cosa che si tocca, quindi è lui a dover essere comodo: 56px
// di altezza minima, che è sopra i 44 raccomandati e sotto l'ingombro di una
// riga sprecata. Il numero sta a destra e non va mai a capo (`shrink-0`),
// perché è la sola informazione che il blocco chiuso deve consegnare.
// ─────────────────────────────────────────────────────────────────────────────

import { ChevronRight } from "lucide-react";

interface BloccoProps {
  titolo: string;
  /** Una riga che dice a cosa serve: il titolo da solo non basta a scegliere. */
  sottotitolo?: string;
  /** Aperto di suo: solo per ciò che si guarda ogni volta. */
  apertoDiDefault?: boolean;
  /**
   * Quanta roba c'è dentro. Si mostra solo se > 0 — uno zero non è una
   * notizia, e un pallino «0» su otto blocchi è rumore. `null` = non lo so
   * ancora (i dati stanno arrivando): anche in quel caso, niente pallino,
   * perché un numero sbagliato è peggio di nessun numero.
   */
  conteggio?: number | null;
  /** Cosa sono quei tot: «da leggere», «in attesa». Il numero nudo non basta. */
  suffisso?: string;
  /** Ambra quando quel numero è gente che aspetta una risposta, non un archivio. */
  tono?: "neutro" | "attesa";
  /** Per riagganciare una prova che già esisteva sul conteggio. */
  testIdConteggio?: string;
  /** Identità della sezione: resta sul `<details>`, che si vede anche chiuso. */
  testId?: string;
  /**
   * Chiamata a ogni apertura del blocco. Serve a chi dentro ha dati da
   * chiedere alla rete: un blocco raro e CHIUSO non deve costare una chiamata
   * a ogni carico della pagina — e se quella chiamata puo' fallire (401 per
   * chi non ha la sessione giusta), e' rumore in console che le prove
   * contano come guasto. Chi la usa decide da se' se ricaricare o no alle
   * aperture successive.
   */
  onApri?: () => void;
  children: React.ReactNode;
}

export const AdminBlocco = ({
  titolo,
  sottotitolo,
  apertoDiDefault = false,
  conteggio = null,
  suffisso,
  tono = "neutro",
  testIdConteggio,
  testId,
  onApri,
  children,
}: BloccoProps) => (
  <details
    open={apertoDiDefault}
    onToggle={(event) => {
      if (event.currentTarget.open) onApri?.();
    }}
    data-testid={testId ?? "admin-blocco"}
    data-blocco="1"
    className="group rounded-2xl border border-adm-bordo bg-adm-surface [&[open]]:pb-4"
  >
    {/* ── UNA GRIGLIA, E IL TITOLO È UN <h2> (2/8, secondo giro) ──
        La prima versione impilava titolo e sottotitolo dentro uno `<span>`, e
        il titolo era uno `<span>` in grassetto. Sembra identico e non lo è:
        le otto sezioni convertite oggi avevano un `<h2>` VERO, e chi naviga
        con un lettore di schermo salta di titolo in titolo. Impaginandole in
        blocchi avevo tolto otto voci da quell'elenco senza accorgermene —
        grassetto e heading si vedono uguali e si ascoltano diversi.
        `<summary>` ammette esplicitamente contenuto di intestazione, quindi
        l'`<h2>` sta qui dentro a norma. La griglia serve proprio a questo:
        sottotitolo sulla seconda riga senza incapsulare l'heading in uno
        `<span>`, che sarebbe annidamento non valido.
        Freccia e numero restano allineati alla PRIMA riga: centrarli li
        porterebbe accanto alla spiegazione, cioè alla riga sbagliata. */}
    <summary className="grid min-h-14 cursor-pointer list-none grid-cols-[auto_1fr_auto] items-start gap-x-3 rounded-2xl px-4 py-3.5 transition hover:bg-adm-surface-2 sm:px-5">
      <ChevronRight className="mt-0.5 size-4 shrink-0 text-adm-muted transition group-open:rotate-90" />
      <h2 className="min-w-0 text-[16px] font-bold text-adm-fg">{titolo}</h2>
      {/* Il pallino non si allinea in cima come la freccia: è alto 28px contro
          i 21 della riga del titolo, e lo farebbe sporgere. Gli basta stare
          sulla PRIMA riga, ed è dove sta. */}
      {typeof conteggio === "number" && conteggio > 0 && (
        <span
          data-testid={testIdConteggio}
          className={
            tono === "attesa"
              ? "inline-flex h-7 shrink-0 items-center rounded-full bg-adm-allerta-soft px-2.5 text-[13px] font-semibold tabular-nums text-adm-allerta"
              : "inline-flex h-7 shrink-0 items-center rounded-full bg-adm-accento-soft px-2.5 text-[13px] font-semibold tabular-nums text-adm-accento-testo"
          }
        >
          {conteggio}
          {suffisso ? ` ${suffisso}` : ""}
        </span>
      )}
      {sottotitolo && (
        <span className="col-start-2 mt-0.5 block text-[13px] text-adm-muted">
          {sottotitolo}
        </span>
      )}
    </summary>
    <div className="px-4 sm:px-5">{children}</div>
  </details>
);
