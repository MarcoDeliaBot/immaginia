// ─────────────────────────────────────────────────────────────────────────────
// LA DIVERSITA' COME VINCOLO, NON COME SCONTO (voce 38).
//
// ── PERCHE' NON BASTA UNA PENALITA' ──
// Fino a qui la varieta' era una sottrazione: il secondo lavoro dello stesso
// autore perdeva 0,35 punti, il terzo 0,70, e cosi' via. Una penalita' lineare
// **non promette niente**: se un autore ha venti lavori tutti molto migliori
// degli altri, venti volte 0,35 non bastano e la prima pagina resta sua. Qui la
// varieta' diventa un vincolo — «al massimo due dello stesso autore ogni dodici
// posti, e mai due di fila» — e un vincolo o e' rispettato o e' RILASSATO, e in
// quel caso lo si dice.
//
// ── LA REGOLA CHE RENDE ONESTO UN VINCOLO ──
// Con un catalogo piccolo i vincoli sono impossibili: dieci lavori di tre
// autori non possono stare due per finestra. La risposta NON e' scartare
// contenuti (un feed che si svuota e' peggio di un feed monotono) e non e'
// nemmeno fingere che vada tutto bene: i vincoli si allentano in un **ordine
// dichiarato**, e l'esito dice quale si e' dovuto allentare e quante volte. Il
// pannello Admin lo mostra; le prove lo verificano.
//
// ── DETERMINISMO ──
// Nessun `Math.random()`, nessun `Date.now()`: a parita' di ingresso l'uscita e'
// identica, anche l'ordine con cui gli elementi arrivano non conta (la prima
// cosa che si fa e' riordinare per punteggio e, a pari punteggio, per id). E'
// cio' che rende la paginazione ripetibile e il confronto offline credibile.
// ─────────────────────────────────────────────────────────────────────────────

import type { RegoleDiversita, RegoleScoperta } from "@/lib/feed/regole-feed";

export interface ElementoFeed {
  id: string;
  autoreId: string;
  /** Categoria del foglio, `null` se su misura: due «su misura» non sono la stessa cosa. */
  categoria: string | null;
  /** Proporzione arrotondata. */
  formato: string;
  /** Primo hashtag, se c'e'. */
  tema: string | null;
  punteggio: number;
  impression: number;
  qualitaSenzaPubblico: number;
}

/** I vincoli, nell'ordine in cui si allentano quando il catalogo non basta. */
export const ORDINE_RILASSAMENTO = [
  "tema",
  "formato",
  "categoria",
  "autorePerFinestra",
  "autoreConsecutivi",
] as const;

export type VincoloDiversita = (typeof ORDINE_RILASSAMENTO)[number];

export interface EsitoDiversita {
  ordine: ElementoFeed[];
  /** Quante volte ogni vincolo e' stato allentato per riuscire a riempire un posto. */
  rilassamenti: Record<VincoloDiversita, number>;
  /** Posti riservati a chi ha ancora poche impression. */
  slotScopertaRichiesti: number;
  /** Di quelli, quanti si sono potuti davvero riempire. */
  slotScopertaRiempiti: number;
  /**
   * Quanti candidati sono stati esaminati in tutto. E' il costo del riordino,
   * misurabile invece che stimato: una prova verifica che NON cresca col
   * catalogo ma solo con la pagina chiesta.
   */
  esaminati: number;
}

/**
 * Un posto e' «di scoperta» secondo una distribuzione uniforme e deterministica:
 * con quota 0,15 sono i posti 7, 14, 20… e non i primi due di ogni finestra.
 * Metterli all'inizio sarebbe piu' semplice e peggiore: la scoperta finirebbe
 * sempre sotto gli occhi e sempre nello stesso punto.
 */
export const eSlotDiScoperta = (indice: number, quota: number): boolean =>
  quota > 0 && Math.floor((indice + 1) * quota) > Math.floor(indice * quota);

const eDaScoprire = (
  elemento: ElementoFeed,
  scoperta: RegoleScoperta,
): boolean =>
  elemento.impression < scoperta.impressionMassime &&
  elemento.qualitaSenzaPubblico >= scoperta.qualitaMinima;

const conta = (
  finestra: readonly ElementoFeed[],
  predicato: (elemento: ElementoFeed) => boolean,
): number => finestra.reduce((somma, e) => somma + (predicato(e) ? 1 : 0), 0);

/**
 * Quali vincoli violerebbe questo elemento se lo mettessi adesso. Si restituisce
 * l'elenco, non un `false`: e' cio' che permette di rilassarne uno per volta
 * invece di arrendersi tutto insieme.
 */
const vincoliViolati = (
  elemento: ElementoFeed,
  emessi: readonly ElementoFeed[],
  regole: RegoleDiversita,
): VincoloDiversita[] => {
  const violati: VincoloDiversita[] = [];
  const finestra = emessi.slice(-regole.finestra);

  let diFila = 0;
  for (let i = emessi.length - 1; i >= 0; i -= 1) {
    if (emessi[i].autoreId !== elemento.autoreId) break;
    diFila += 1;
  }
  if (diFila >= regole.autoreConsecutivi) violati.push("autoreConsecutivi");
  if (
    conta(finestra, (e) => e.autoreId === elemento.autoreId) >=
    regole.autorePerFinestra
  ) {
    violati.push("autorePerFinestra");
  }
  if (
    elemento.categoria !== null &&
    conta(finestra, (e) => e.categoria === elemento.categoria) >=
      regole.categoriaPerFinestra
  ) {
    violati.push("categoria");
  }
  if (
    conta(finestra, (e) => e.formato === elemento.formato) >=
    regole.formatoPerFinestra
  ) {
    violati.push("formato");
  }
  if (
    elemento.tema !== null &&
    conta(finestra, (e) => e.tema === elemento.tema) >= regole.temaPerFinestra
  ) {
    violati.push("tema");
  }
  return violati;
};

/**
 * Quanto in profondita' bisogna allentare per far passare questo elemento: 1 se
 * basta lasciar correre il tema, 5 se serve arrivare fino agli autori di fila.
 * E' l'ordine dichiarato in ORDINE_RILASSAMENTO, letto come una scala.
 */
const livelloDiRilassamento = (violati: readonly VincoloDiversita[]): number =>
  violati.reduce(
    (massimo, vincolo) =>
      Math.max(massimo, ORDINE_RILASSAMENTO.indexOf(vincolo) + 1),
    0,
  );

/**
 * Il costo massimo del riordino: due passate di `scansioneMassima` per ogni
 * posto chiesto. Non dipende dalla grandezza del catalogo — ed e' questa la
 * ragione per cui la prima pagina costa uguale con cento o con centomila
 * lavori pubblicati.
 */
export const tettoDiEsame = (regole: RegoleDiversita, fino: number): number =>
  Math.max(0, fino) * regole.scansioneMassima * 2;

/**
 * Riordina i candidati rispettando i vincoli, fermandosi al posto `fino`.
 *
 * Fermarsi presto non e' un'ottimizzazione qualunque: e' cio' che rende il
 * costo del feed proporzionale alla PAGINA CHIESTA e non al catalogo. La
 * pagina 1 riordina 24 posti anche se i candidati sono mille.
 */
export const ordinaConDiversita = (
  candidati: readonly ElementoFeed[],
  regole: RegoleDiversita,
  scoperta: RegoleScoperta,
  fino: number,
): EsitoDiversita => {
  const rimasti = [...candidati].sort(
    (a, b) => b.punteggio - a.punteggio || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
  const ordine: ElementoFeed[] = [];
  const rilassamenti: Record<VincoloDiversita, number> = {
    tema: 0,
    formato: 0,
    categoria: 0,
    autorePerFinestra: 0,
    autoreConsecutivi: 0,
  };
  let slotScopertaRichiesti = 0;
  let slotScopertaRiempiti = 0;
  let esaminati = 0;

  const quanti = Math.min(fino, rimasti.length);
  for (let posto = 0; posto < quanti; posto += 1) {
    const scansione = Math.min(rimasti.length, regole.scansioneMassima);
    const scoprire = eSlotDiScoperta(posto, regole.quotaScoperta);
    if (scoprire) slotScopertaRichiesti += 1;

    // Primo giro: il posto di scoperta cerca solo fra chi e' ancora da scoprire.
    let scelto = -1;
    if (scoprire) {
      for (let i = 0; i < scansione; i += 1) {
        esaminati += 1;
        if (
          eDaScoprire(rimasti[i], scoperta) &&
          vincoliViolati(rimasti[i], ordine, regole).length === 0
        ) {
          scelto = i;
          slotScopertaRiempiti += 1;
          break;
        }
      }
    }

    // Secondo giro, UNO SOLO: si cerca il migliore che non violi niente e,
    // mentre lo si cerca, si tiene da parte quello che costerebbe il
    // rilassamento piu' leggero. Cosi' il caso «nessuno va bene» non paga una
    // scansione per ogni livello — il costo del riordino resta due passate per
    // posto, ed e' un tetto che non dipende dal catalogo (lo verifica una prova).
    let ripiego = -1;
    let livelloRipiego = Number.POSITIVE_INFINITY;
    let violatiRipiego: VincoloDiversita[] = [];
    if (scelto < 0) {
      for (let i = 0; i < scansione; i += 1) {
        esaminati += 1;
        const violati = vincoliViolati(rimasti[i], ordine, regole);
        if (violati.length === 0) {
          scelto = i;
          break;
        }
        const livello = livelloDiRilassamento(violati);
        if (livello < livelloRipiego) {
          livelloRipiego = livello;
          ripiego = i;
          violatiRipiego = violati;
        }
      }
    }

    // Nessuno rispettava tutto: si prende chi chiede il rilassamento piu'
    // leggero e si REGISTRA quale vincolo si e' dovuto allentare. Un feed non
    // si svuota mai per un vincolo; al massimo lo dichiara.
    if (scelto < 0 && ripiego >= 0) {
      scelto = ripiego;
      for (const vincolo of violatiRipiego) rilassamenti[vincolo] += 1;
    }

    // Non puo' restare -1 finche' `rimasti` non e' vuoto, ma se un giorno
    // l'elenco dei vincoli cambiasse meglio un feed completo che un feed vuoto.
    if (scelto < 0) scelto = 0;
    ordine.push(rimasti.splice(scelto, 1)[0]);
  }

  return {
    ordine,
    rilassamenti,
    slotScopertaRichiesti,
    slotScopertaRiempiti,
    esaminati,
  };
};
