// ─────────────────────────────────────────────────────────────────────────────
// IL FEED, DALL'INIZIO ALLA FINE — E LA PAGINA 2 CHE NON RIPETE LA PAGINA 1.
//
// ── IL DIFETTO CHE QUESTO FILE CHIUDE ──
// Un feed ordinato per punteggio e paginato con OFFSET ripete e perde elementi
// ogni volta che il punteggio cambia fra una pagina e l'altra — e qui cambia da
// solo, perche' la freschezza dipende dall'ora. Chi scorre vede due volte lo
// stesso lavoro e non vede mai un altro, senza che nessun errore compaia da
// nessuna parte.
//
// La cura e' un CURSORE che congela tre cose per tutta la scorsa: l'istante di
// riferimento (quindi l'eta' di ogni lavoro), il seme della varieta' e la
// versione delle regole. La pagina 2 ricostruisce la stessa identica fila della
// pagina 1 e ne prende il pezzo successivo. Il cursore congela anche il
// CATALOGO: si considerano solo i lavori pubblicati prima dell'istante, cosi'
// una pubblicazione a meta' scorsa non sposta tutto di un posto.
//
// Il cursore non nasconde niente: e' leggibile a occhio (`istante.seme.versione`).
// Non contiene dati personali — il seme e' un'impronta stabile, non un'identita'.
// ─────────────────────────────────────────────────────────────────────────────

import {
  chiaveFormato,
  categoriaFoglio,
} from "@/lib/feed/formato-foglio";
import {
  ordinaConDiversita,
  type ElementoFeed,
  type EsitoDiversita,
} from "@/lib/feed/diversita-feed";
import {
  calcolaPunteggio,
  type PunteggioFeed,
  type SegnaliFeed,
} from "@/lib/feed/punteggio-feed";
import type { RegoleFeed } from "@/lib/feed/regole-feed";

/**
 * I parametri di una scorsa: cio' che va tenuto fermo dalla prima all'ultima
 * pagina. ⚠️ Non si serializzano e non viaggiano: il cursore consegnato al
 * browser e' un id opaco firmato (`lib/feed/cursore.ts`) e tutto questo vive in
 * una riga del database. Una prima versione li scriveva in chiaro nel cursore —
 * col seme che era un'impronta invertibile dell'indirizzo IP.
 */
export interface ParametriScorsa {
  /** Istante di riferimento in millisecondi: congela eta' e catalogo. */
  istante: number;
  /** Seme della varieta': impronta pseudonima, vuota per i confronti offline. */
  seme: string;
  /** Versione delle regole con cui e' cominciata la scorsa. */
  versione: string;
}

export interface DiagnosticaFeed {
  /** Quanti candidati sono arrivati dal database. */
  candidati: number;
  /** Quanti ne sono rimasti dopo aver congelato il catalogo all'istante del cursore. */
  ammessi: number;
  rilassamenti: EsitoDiversita["rilassamenti"];
  slotScopertaRichiesti: number;
  slotScopertaRiempiti: number;
  /** Costo del riordino: quanti candidati sono stati esaminati. */
  esaminati: number;
  /** Quanti lavori hanno la posizione media registrata: senza, la correzione non agisce. */
  conPosizione: number;
  /** Quanti hanno la cura della tela calcolata. */
  conCura: number;
}

export interface RisultatoFeed {
  versione: string;
  parametri: ParametriScorsa;
  /** Gli elementi della pagina chiesta, in ordine. */
  pagina: ElementoFeed[];
  /** `null` quando la fila e' finita. */
  paginaSuccessiva: number | null;
  /** Il punteggio di ogni elemento della pagina, per la spiegazione in Admin. */
  punteggi: Map<string, PunteggioFeed>;
  diagnostica: DiagnosticaFeed;
}

export const elementoDaSegnali = (
  segnali: SegnaliFeed,
  punteggio: PunteggioFeed,
): ElementoFeed => ({
  id: segnali.id,
  autoreId: segnali.autoreId,
  categoria: categoriaFoglio(segnali.larghezza, segnali.altezza),
  formato: chiaveFormato(segnali.larghezza, segnali.altezza),
  tema: segnali.tema,
  punteggio: punteggio.totale,
  impression: segnali.impression,
  qualitaSenzaPubblico: punteggio.qualitaSenzaPubblico,
});

/**
 * Compone la pagina chiesta.
 *
 * `pubblicatoMs` di ogni segnale serve a congelare il catalogo: chi e' stato
 * pubblicato dopo l'istante del cursore non entra in questa scorsa. Chi non lo
 * dichiara entra sempre (nei confronti offline non serve congelare niente).
 */
export const componiFeed = ({
  segnali,
  regole,
  parametri,
  pagina,
  perPagina,
}: {
  segnali: readonly (SegnaliFeed & { pubblicatoMs?: number })[];
  regole: RegoleFeed;
  parametri: ParametriScorsa;
  pagina: number;
  perPagina: number;
}): RisultatoFeed => {
  const ammessi = segnali.filter(
    (s) => s.pubblicatoMs === undefined || s.pubblicatoMs <= parametri.istante,
  );

  const punteggi = new Map<string, PunteggioFeed>();
  const elementi: ElementoFeed[] = [];
  for (const s of ammessi) {
    const punteggio = calcolaPunteggio(s, regole, parametri.seme);
    punteggi.set(s.id, punteggio);
    elementi.push(elementoDaSegnali(s, punteggio));
  }

  const fino = pagina * perPagina;
  const esito = ordinaConDiversita(
    elementi,
    regole.diversita,
    regole.scoperta,
    fino,
  );
  const inizio = (pagina - 1) * perPagina;
  const fetta = esito.ordine.slice(inizio, inizio + perPagina);

  return {
    versione: regole.versione,
    parametri,
    pagina: fetta,
    // C'e' una pagina dopo solo se la fila ne ha davvero altri: `ordine` si
    // ferma a `fino`, quindi se e' piu' corto il catalogo e' esaurito.
    paginaSuccessiva:
      esito.ordine.length >= fino && ammessi.length > fino ? pagina + 1 : null,
    punteggi,
    diagnostica: {
      candidati: segnali.length,
      ammessi: ammessi.length,
      rilassamenti: esito.rilassamenti,
      slotScopertaRichiesti: esito.slotScopertaRichiesti,
      slotScopertaRiempiti: esito.slotScopertaRiempiti,
      esaminati: esito.esaminati,
      conPosizione: ammessi.filter((s) => s.posizioneMedia !== null).length,
      conCura: ammessi.filter((s) => s.curaDisponibile).length,
    },
  };
};
