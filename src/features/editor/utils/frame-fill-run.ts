// ─────────────────────────────────────────────────────────────────────────────
// RIEMPIRE PIU' CELLE, E DIRE LA VERITA' SU QUANTE (voce 95).
//
// ⚠️ IL NUMERO ERA DECISO PRIMA CHE PARTISSE UN SOLO CARICAMENTO.
// `fillEmptyFrames` calcolava `Math.min(celle, urls)` e tornava QUELLO, subito,
// in modo sincrono; il pannello lo stampava come «{n} foto inserite». Dentro il
// callback una foto illeggibile faceva `finish(); return;` — cioe' contava lo
// stesso — quindi con tre foto di cui due rotte si leggeva «3 foto inserite»
// davanti a un collage con una foto sola.
//
// ── PERCHE' UN FILE A PARTE, E PURO ──
// La geometria del riempimento sta in `frame-fit.ts`, il disegno in
// `editor-frame-fill.ts` con Fabric dentro. Quello che si sbagliava non era ne'
// l'una ne' l'altro: era la CONTABILITA' — quante ne sono entrate, quando si
// salva. Qui `dipingi` e' iniettabile, quindi quella contabilita' si prova per
// comportamento e senza un browser, che e' l'unico modo in cui una prova su
// questo difetto poteva esistere.
// ─────────────────────────────────────────────────────────────────────────────

/** Com'e' andato un riempimento in blocco. */
export interface EsitoCollage {
  /** Quante foto sono DAVVERO entrate in una cella. */
  entrate: number;
  /** Quante ci si e' provato: il minimo fra celle vuote e foto scelte. */
  tentate: number;
}

export interface CorsaRiempimento<T> {
  celle: T[];
  /**
   * Le sorgenti, **buchi compresi**. `null` = quel file non si e' potuto
   * leggere: conta in `tentate` e non in `entrate`, e per lui `dipingi` non
   * viene chiamata — non c'e' niente da caricare.
   *
   * ⚠️ Prima i buchi venivano tolti con `urls.filter(Boolean)` **prima** di
   * arrivare qui: il conto diventava piu' piccolo di quello che la persona
   * aveva scelto, e un file illeggibile spariva senza che nessuno lo dicesse.
   */
  urls: (string | null)[];
  /**
   * Carica e dipinge UNA cella. `true` **solo a foto davvero dentro**: e' lo
   * stesso contratto di `addImage` e `fillFrameWithImage`. Puo' sollevare.
   */
  dipingi: (cella: T, url: string, indice: number) => Promise<boolean>;
  /**
   * Si chiama UNA volta sola, e **dopo che tutti i caricamenti sono rientrati**
   * — non dopo che l'ultimo e' partito. Un salvataggio per foto farebbe di otto
   * foto otto passi di Annulla; un salvataggio anticipato scriverebbe un
   * collage a meta'. Non si chiama se non e' entrato niente: non c'e' niente
   * da salvare, e un passo di Annulla per nulla e' rumore.
   */
  salva: () => void;
}

export const riempiCelle = async <T>(o: CorsaRiempimento<T>): Promise<EsitoCollage> => {
  const tentate = Math.min(o.celle.length, o.urls.length);
  if (tentate === 0) return { entrate: 0, tentate: 0 };
  const esiti = await Promise.all(
    Array.from({ length: tentate }, async (_vuoto, indice) => {
      const url = o.urls[indice];
      // Un file non letto e' un tentativo fallito, non un tentativo mai fatto.
      if (typeof url !== "string") return false;
      try {
        return (await o.dipingi(o.celle[indice], url, indice)) === true;
      } catch {
        // Una foto illeggibile non ferma le altre — era gia' cosi' e va bene —
        // ma adesso non conta come entrata.
        return false;
      }
    }),
  );
  const entrate = esiti.filter(Boolean).length;
  if (entrate > 0) o.salva();
  return { entrate, tentate };
};

/**
 * Legge una lista di file e **si chiude sempre**.
 *
 * ⚠️ SOSTITUISCE UN CONTATORE CHE POTEVA NON ARRIVARE MAI A ZERO (voce 95,
 * trovato da Marco in revisione). `onPickMany` teneva
 * `let pending = files.length` e lo scalava SOLO dentro `reader.onload`;
 * `onerror` e `onabort` non esistevano. Bastava un file illeggibile e il ramo
 * che riempie le celle non partiva — e con lui non partiva nemmeno lo stato
 * «sto lavorando», che stava dentro quel ramo: tre stati su tre assenti, e
 * nessun modo di distinguerlo dal non aver cliccato.
 *
 * ⚠️ NON E' UNA GUARDIA IN PIU' SULLO STESSO DISEGNO: e' un disegno in cui
 * «non arrivare a zero» non e' rappresentabile. `Promise.all` si chiude quando
 * tutte si chiudono, e qui nessuna puo' rifiutare.
 *
 * Chi non si legge diventa `null` **al suo posto**: la lunghezza si conserva,
 * perche' «tre file, uno non entrato» e «due file» sono due frasi diverse e
 * solo la prima e' vera.
 */
export const leggiTutti = async <F>(
  files: F[],
  leggi: (file: F) => Promise<string | null>,
): Promise<(string | null)[]> =>
  Promise.all(
    files.map(async (file) => {
      try {
        const letto = await leggi(file);
        return typeof letto === "string" ? letto : null;
      } catch {
        return null;
      }
    }),
  );
