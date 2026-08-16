import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { CODICI_LINGUA } from "@/lib/i18n/lingue";
import { enVideo } from "@/lib/i18n/en-video";

// ─────────────────────────────────────────────────────────────────────────────
// L'INVENTARIO DELLE CHIAVI NUOVE, IN TUTTE LE LINGUE.
//
// ── PERCHE' NON BASTA IL `typecheck` ──
// `it.ts` e compagni sono `Record<TranslationKey, string>`, quindi TypeScript
// garantisce che la chiave ESISTA ovunque. Non garantisce che sia TRADOTTA: il
// modo piu' comune di «finire» una funzione e' incollare la frase inglese in
// trentacinque file, e il tipo resta verde. Il cancello `test:i18n` lo prende
// per via statistica (una frase identica in dieci lingue e' una copia); qui si
// pretende in modo diretto, sulle chiavi di QUESTA voce.
//
// ── PERCHE' LE CHIAVI STANNO IN `en-video.ts` E NON IN `en.ts` ──
// `en.ts` viaggia nel pacchetto iniziale di OGNI pagina: una chiave nata nello
// Studio Video farebbe sforare il budget dell'editor, che con lo Studio Video
// non c'entra niente. E' successo davvero con `video.clipActions`.
//
// ⚠️ Le lingue sono TRENTASEI. Il commento in `lingue.ts` dice ancora
// «trentadue»: l'elenco vero e' la fonte, e questa prova lo legge invece di
// fidarsi della prosa.
// ─────────────────────────────────────────────────────────────────────────────

/** Le chiavi che la voce 6 aggiunge. Poche, e nessuna decorativa. */
const CHIAVI_NUOVE = [
  // ── ritaglio ──
  "video.inquadratura",          // il pulsante che entra in modalita' ritaglio
  "video.inquadraturaAiuto",     // la riga che spiega il gesto, incluso da tastiera
  "video.inquadraturaIntera",    // «tutto il fotogramma»: il modo di tornare indietro
  "video.inquadraturaFatto",     // esce dalla modalita'
  "video.inquadraturaManiglia",  // aria-label della maniglia, per chi usa un lettore
  // ── keyframe ──
  "video.keyframe",              // il rombo che accende l'animazione
  "video.keyframeAggiungi",
  "video.keyframeTogli",
  "video.keyframeCurva",
  "video.curva.lineare",
  "video.curva.morbido",
  "video.curva.entra",
  "video.curva.esce",
] as const;

/** I dizionari tradotti: tutti tranne l'inglese. */
const TRADOTTE = CODICI_LINGUA.filter((l) => l !== "en");

const dizionario = async (lang: string): Promise<Record<string, string>> => {
  const mod = (await import(`@/lib/i18n/${lang}`)) as Record<string, unknown>;
  const trovato = Object.values(mod).find(
    (v) => v && typeof v === "object" && !Array.isArray(v),
  );
  assert.ok(trovato, `${lang}: nessun oggetto dizionario esportato`);
  return trovato as Record<string, string>;
};

describe("i18n · le chiavi della voce 6", () => {
  it("le lingue sono 36, e la prova le legge dall'elenco vero", () => {
    // Controllo positivo della sonda: se domani l'elenco cambiasse e questa
    // prova continuasse a guardarne trentadue, «tutte tradotte» sarebbe una
    // buona notizia falsa.
    assert.equal(CODICI_LINGUA.length, 36, `lingue trovate: ${CODICI_LINGUA.length}`);
    assert.equal(TRADOTTE.length, 35);
  });

  it("ogni chiave nuova esiste in inglese", () => {
    const en = enVideo as unknown as Record<string, string>;
    const mancanti = CHIAVI_NUOVE.filter((k) => !en[k]);
    assert.deepEqual(mancanti, [], `chiavi assenti da en-video.ts: ${mancanti.join(", ")}`);
  });

  it("nessuna chiave nuova e' vuota o un segnaposto", () => {
    const en = enVideo as unknown as Record<string, string>;
    for (const k of CHIAVI_NUOVE) {
      const v = en[k];
      if (!v) continue; // lo dice la prova sopra
      assert.ok(v.trim().length > 0, `${k}: vuota`);
      assert.ok(!/^TODO|^\?\?\?|^xxx/i.test(v), `${k}: segnaposto «${v}»`);
    }
  });

  it("ogni chiave nuova esiste in tutte e 35 le lingue tradotte", async () => {
    const buchi: string[] = [];
    for (const lang of TRADOTTE) {
      const d = await dizionario(lang);
      for (const k of CHIAVI_NUOVE) if (!d[k]) buchi.push(`${lang}·${k}`);
    }
    assert.deepEqual(buchi, [], `chiavi mancanti: ${buchi.slice(0, 20).join(", ")}`);
  });

  it("nessuna e' rimasta in inglese di ripiego", async () => {
    // ⚠️ Le etichette delle curve sono l'eccezione onesta: «lineare» in
    // italiano e in inglese non e' la stessa parola, ma in qualche lingua una
    // traduzione puo' coincidere davvero con l'inglese. Qui si pretende che il
    // ripiego non sia la REGOLA — non che non esista mai — cosi' la sonda non
    // segnala il giusto insieme allo sbagliato e non si impara a ignorarla.
    const en = enVideo as unknown as Record<string, string>;
    for (const lang of TRADOTTE) {
      const d = await dizionario(lang);
      const uguali = CHIAVI_NUOVE.filter((k) => d[k] && en[k] && d[k] === en[k]);
      assert.ok(
        uguali.length <= 2,
        `${lang}: ${uguali.length} chiavi identiche all'inglese (${uguali.join(", ")})`,
      );
    }
  });

  it("i segnaposto sopravvivono alla traduzione", async () => {
    // `{n}` perso in traduzione non si vede rileggendo: si vede all'utente come
    // «{n}» stampato sullo schermo.
    const en = enVideo as unknown as Record<string, string>;
    const segnaposti = (s: string) => (s.match(/\{[a-zA-Z]+\}/g) ?? []).sort().join(",");
    for (const lang of TRADOTTE) {
      const d = await dizionario(lang);
      for (const k of CHIAVI_NUOVE) {
        if (!d[k] || !en[k]) continue;
        assert.equal(segnaposti(d[k]), segnaposti(en[k]), `${lang}·${k}: segnaposto diversi`);
      }
    }
  });
});
