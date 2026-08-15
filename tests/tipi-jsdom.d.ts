// ─────────────────────────────────────────────────────────────────────────────
// UNA DICHIARAZIONE MINIMA PER `jsdom`, e perché non si aggiunge una dipendenza.
//
// `jsdom` è già una dipendenza del progetto e viene usato in `e2e/`, ma là i
// file sono `.mjs` e i tipi non servono. Le prove unitarie sono TypeScript, e
// senza dichiarazione l'import diventa `any` implicito — che `tsc` rifiuta.
//
// La strada ovvia sarebbe `npm i -D @types/jsdom`. Non si fa per due motivi:
// una dipendenza in più va mantenuta e aggiornata per sempre, e di `jsdom` qui
// servono **tre cose**: la finestra, il parser e il serializzatore. Dichiararle
// costa dieci righe e non aggiunge niente da aggiornare.
//
// Se un giorno servisse molto di più di questo, allora sì: meglio i tipi veri
// che una dichiarazione che cresce.
// ─────────────────────────────────────────────────────────────────────────────
declare module "jsdom" {
  export class JSDOM {
    // `url` da un'origine vera a `localStorage`; `pretendToBeVisual` accende
    // `requestAnimationFrame`, che serve a chi rende componenti React veri.
    constructor(
      html?: string,
      opzioni?: { url?: string; pretendToBeVisual?: boolean },
    );
    readonly window: {
      document: Document;
      DOMParser: { new (): DOMParser };
      XMLSerializer: { new (): XMLSerializer };
    };
  }
}
