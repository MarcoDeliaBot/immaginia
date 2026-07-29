// ─────────────────────────────────────────────────────────────────────────────
// LE CINQUE VISTE, E LE SEZIONI DELL'ELENCO (voce 1 della coda, 29/7).
//
// ── PERCHÉ QUESTO FILE ESISTE: LE VISTE NON FILTRAVANO NIENTE ──
// Le linguette «Tutti · Recenti · Preferiti · Condivisi · Pubblicati» sono nate
// nella release 37 e la roadmap le dava per fatte. Non lo erano: `view2` veniva
// dichiarato, messo in stato, passato al componente, usato UNA volta per
// colorare la linguetta attiva e riscritto al clic — e **mai letto da nessun
// filtro**. La lista arrivava da `useGetProjects({sort, archived, folder,
// starred, trash})`, dove nessun parametro dipende dalla vista.
//
// Quindi premendo «Pubblicati» si accendeva la linguetta e l'elenco restava
// identico. È la famiglia di difetto già pagata con la bacchetta magica (una
// funzione senza porta) ma peggiore da scoprire: qui il comando c'è, si vede,
// si preme e **risponde** — cambia colore. Chi lo usa non ha modo di capire che
// non è successo niente, perché qualcosa è successo.
//
// ── PERCHÉ È UN MODULO PURO E NON CODICE DENTRO IL COMPONENTE ──
// `projects-view.tsx` è a 1032 righe e ha un tetto in CI. Ma soprattutto: una
// regola di selezione si prova con una tabella di casi, non aprendo un browser
// e contando le schede a occhio. Qui dentro non c'è React, quindi la prova
// costa millisecondi e copre i casi che a mano non si guardano mai — l'elenco
// vuoto, i progetti senza data, quelli condivisi E pubblicati insieme.
// ─────────────────────────────────────────────────────────────────────────────

import type { TranslationKey } from "@/lib/i18n";

/** Il minimo che serve per decidere: nessuna dipendenza dal tipo del componente. */
export interface ProgettoSelezionabile {
  id: string;
  starred?: boolean | null;
  isPublic?: boolean;
  /** Vero quando il progetto è di qualcun altro e a me è stato condiviso. */
  sharedWithMe?: boolean;
  updatedAt: string | Date;
}

export type Vista = "all" | "recent" | "starred" | "shared" | "published";

/**
 * «Recenti» = toccati negli ultimi sette giorni.
 *
 * Sette e non trenta per una ragione di significato: se «Recenti» contiene
 * quasi tutto non è una vista, è un sinonimo di «Tutti» — e due linguette che
 * mostrano la stessa cosa insegnano che le linguette non servono. È la stessa
 * finestra scelta il 27/7 per «Progetti non completati».
 */
export const GIORNI_RECENTI = 7;

const millisecondi = (valore: string | Date): number => {
  const d = valore instanceof Date ? valore : new Date(valore);
  const t = d.getTime();
  // Una data illeggibile non è «vecchia»: è sconosciuta. Trattarla come vecchia
  // farebbe sparire il progetto da «Recenti» senza che nessuno sappia perché.
  return Number.isNaN(t) ? Number.NEGATIVE_INFINITY : t;
};

export const eRecente = (p: ProgettoSelezionabile, adesso: number): boolean => {
  const t = millisecondi(p.updatedAt);
  if (t === Number.NEGATIVE_INFINITY) return false;
  return adesso - t <= GIORNI_RECENTI * 24 * 60 * 60 * 1000;
};

/**
 * Il filtro delle cinque viste.
 *
 * `adesso` si passa da fuori invece di leggere l'orologio qui: una funzione che
 * chiede l'ora al sistema non si può provare — il caso «esattamente al confine
 * dei sette giorni» diventerebbe irriproducibile.
 */
export const filtraPerVista = <T extends ProgettoSelezionabile>(
  progetti: T[],
  vista: Vista,
  adesso: number,
): T[] => {
  switch (vista) {
    case "recent":
      return progetti.filter((p) => eRecente(p, adesso));
    case "starred":
      return progetti.filter((p) => Boolean(p.starred));
    case "shared":
      return progetti.filter((p) => Boolean(p.sharedWithMe));
    case "published":
      return progetti.filter((p) => Boolean(p.isPublic));
    case "all":
    default:
      return progetti;
  }
};

export interface Sezione<T> {
  id: "resume" | "shared" | "published";
  /** Riusa le chiavi delle linguette: zero traduzioni nuove in 32 dizionari. */
  titolo: TranslationKey;
  progetti: T[];
}

/**
 * Le SEZIONI: raggruppamenti, non filtri.
 *
 * La differenza chiesta da Marco è precisa. Un filtro pretende che tu sappia
 * già cosa cerchi e ti nasconde il resto; una sezione ti fa **trovare** senza
 * chiedere niente. Per questo le sezioni convivono nella stessa pagina invece
 * di escludersi.
 *
 * Tre decisioni che valgono più del codice:
 *
 * · **Un progetto compare in una sezione sola.** Uno condiviso con me e anche
 *   pubblicato apparirebbe due volte, e due schede identiche nella stessa
 *   pagina si leggono come un duplicato — cioè come un difetto. L'ordine di
 *   assegnazione è quello sotto, dal più specifico al più generico.
 *
 * · **Una sezione vuota non si disegna.** Un titolo con niente sotto è peggio
 *   di un titolo assente: sembra che il contenuto sia sparito.
 *
 * · **Il resto NON viene buttato.** Quello che non entra in nessuna sezione
 *   torna in `avanzano`, e va disegnato dopo. Un raggruppamento che nasconde in
 *   silenzio ciò che non sa classificare è il modo più rapido per far credere
 *   che un lavoro sia stato perso.
 */
export const sezioniDi = <T extends ProgettoSelezionabile>(
  progetti: T[],
  adesso: number,
): { sezioni: Sezione<T>[]; avanzano: T[] } => {
  const presi = new Set<string>();
  const prendi = (filtro: (p: T) => boolean): T[] => {
    const scelti = progetti.filter((p) => !presi.has(p.id) && filtro(p));
    for (const p of scelti) presi.add(p.id);
    return scelti;
  };

  // «Condivisi con te» per primo: è l'unica sezione che parla di lavoro di
  // ALTRI, quindi è quella che si perderebbe più facilmente in mezzo al
  // proprio. «Pubblicati» poi. «Continua a lavorare» per ultimo fra le tre
  // perché è la più larga, e prendendola prima svuoterebbe le altre due.
  const condivisi = prendi((p) => Boolean(p.sharedWithMe));
  const pubblicati = prendi((p) => Boolean(p.isPublic));
  const riprendi = prendi((p) => eRecente(p, adesso));

  const sezioni: Sezione<T>[] = [
    { id: "resume", titolo: "dash.tab.recent", progetti: riprendi },
    { id: "shared", titolo: "dash.tab.shared", progetti: condivisi },
    { id: "published", titolo: "dash.tab.published", progetti: pubblicati },
  ].filter((s) => s.progetti.length > 0) as Sezione<T>[];

  return { sezioni, avanzano: progetti.filter((p) => !presi.has(p.id)) };
};
