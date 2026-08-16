import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { CODICI_LINGUA } from "@/lib/i18n/lingue";
import { enVideo } from "@/lib/i18n/en-video";
import { avvisiEsportazione } from "@/features/video/avvisi";

// ─────────────────────────────────────────────────────────────────────────────
// LE DUE FRASI CHE MANCAVANO, IN TUTTE E TRENTASEI LE LINGUE (15/8, voce 6).
//
// Nascono da due casi in cui l'interfaccia diceva una cosa falsa o generica:
//  · `video.inquadraturaPersa` — l'inquadratura non e' arrivata nel file.
//    Prima usciva la frase delle TRANSIZIONI, che parla d'altro.
//  · `video.clipSenzaFile` — riaprendo, i byte di una clip non si trovano.
//    Prima usciva «Something went wrong», che non dice cosa fare.
// ─────────────────────────────────────────────────────────────────────────────

const CHIAVI = ["video.inquadraturaPersa", "video.clipSenzaFile"] as const;
const TRADOTTE = CODICI_LINGUA.filter((l) => l !== "en");

const dizionario = async (lang: string): Promise<Record<string, string>> => {
  const mod = (await import(`@/lib/i18n/${lang}`)) as Record<string, unknown>;
  const trovato = Object.values(mod).find(
    (v) => v && typeof v === "object" && !Array.isArray(v),
  );
  assert.ok(trovato, `${lang}: nessun oggetto dizionario esportato`);
  return trovato as Record<string, string>;
};

describe("i18n · le frasi degli avvisi", () => {
  it("la sonda guarda tutte e 36 le lingue dell'elenco vero", () => {
    assert.equal(CODICI_LINGUA.length, 36);
    assert.equal(TRADOTTE.length, 35);
  });

  it("ogni chiave che gli avvisi possono produrre esiste in inglese", () => {
    // ⚠️ Il legame che conta: l'elenco non e' scritto a mano qui, si RICAVA da
    // cio' che la funzione degli avvisi puo' emettere. Aggiungere un avviso
    // senza la sua frase diventa rosso da solo.
    const emesse = new Set<string>();
    for (const trans of [false, true])
      for (const rit of [[], ["a"]])
        for (const senza of [[], ["b"]])
          for (const a of avvisiEsportazione({
            transizioniFallite: trans,
            ritagliPersi: rit,
            clipSenzaFile: senza,
          }))
            emesse.add(a.chiave);
    const en = enVideo as unknown as Record<string, string>;
    const mancanti = [...emesse].filter((k) => !en[k]);
    assert.deepEqual(mancanti, [], `avvisi senza frase inglese: ${mancanti.join(", ")}`);
    for (const k of CHIAVI) assert.ok(emesse.has(k), `${k} non e' emessa da nessun avviso`);
  });

  it("le due frasi nuove esistono in tutte e 35 le lingue tradotte", async () => {
    const buchi: string[] = [];
    for (const lang of TRADOTTE) {
      const d = await dizionario(lang);
      for (const k of CHIAVI) if (!d[k]) buchi.push(`${lang}·${k}`);
    }
    assert.deepEqual(buchi, [], `mancano: ${buchi.slice(0, 20).join(", ")}`);
  });

  it("nessuna e' rimasta in inglese", async () => {
    const en = enVideo as unknown as Record<string, string>;
    const copie: string[] = [];
    for (const lang of TRADOTTE) {
      const d = await dizionario(lang);
      for (const k of CHIAVI) if (d[k] && d[k] === en[k]) copie.push(`${lang}·${k}`);
    }
    assert.deepEqual(copie, [], `identiche all'inglese: ${copie.join(", ")}`);
  });

  it("i segnaposto sopravvivono alla traduzione", async () => {
    const en = enVideo as unknown as Record<string, string>;
    const segnaposti = (s: string) => (s.match(/\{[a-zA-Z]+\}/g) ?? []).sort().join(",");
    for (const lang of TRADOTTE) {
      const d = await dizionario(lang);
      for (const k of CHIAVI) {
        if (!d[k] || !en[k]) continue;
        assert.equal(segnaposti(d[k]), segnaposti(en[k]), `${lang}·${k}`);
      }
    }
  });

  it("la frase dell'inquadratura non parla di transizioni, in nessuna lingua", async () => {
    // Controllo positivo della sonda: se domani qualcuno copiasse la frase
    // delle transizioni dentro quella dell'inquadratura, questa riga la vede.
    for (const lang of ["en", ...TRADOTTE]) {
      const d =
        lang === "en"
          ? (enVideo as unknown as Record<string, string>)
          : await dizionario(lang);
      assert.notEqual(
        d["video.inquadraturaPersa"],
        d["video.transJoinFailed"],
        `${lang}: le due frasi sono la stessa`,
      );
    }
  });
});
