import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  aggiungiParolaPersonale,
  costruisciIndice,
  leggiParolePersonali,
  parseDizionario,
  paroleSconosciute,
  sostituisci,
  spezza,
  suggerimenti,
  CHIAVE_PERSONALI,
} from "@/features/editor/utils/correttore";

// ─────────────────────────────────────────────────────────────────────────────
// 144-E — IL CORRETTORE ORTOGRAFICO: la logica è PURA (in correttore.ts) e qui
// gira con un dizionario di poche parole, senza scaricare `public/dict/it.txt`.
// Il file vero esiste (126.144 voci) ed è già in produzione; le prove esercitano
// le regole: tokenizzazione con posizioni, maiuscole, parole personali,
// suggerimenti per distanza e sostituzione al posto giusto.
// ─────────────────────────────────────────────────────────────────────────────

const DIZ = new Set(["ciao", "casa", "sole", "amico", "elettricista", "però"]);

describe("il dizionario", () => {
  it("parse: una parola per riga, minuscolo, righe vuote fuori", () => {
    const d = parseDizionario("Ciao\n\ncasa\nSOLE\n\n");
    assert.deepEqual([...d].sort(), ["casa", "ciao", "sole"]);
  });
});

describe("spezza", () => {
  it("restituisce parole con posizione, e l'apostrofo spezza", () => {
    const pezzi = spezza("L'amico di casa");
    assert.deepEqual(
      pezzi.map((p) => p.parola),
      ["L", "amico", "di", "casa"],
    );
    assert.equal(pezzi[1].inizio, 2);
    assert.equal(pezzi[1].fine, 7);
  });

  it("le lettere accentate restano dentro la parola", () => {
    assert.deepEqual(spezza("però così").map((p) => p.parola), ["però", "così"]);
  });
});

describe("paroleSconosciute", () => {
  it("segnala le parole fuori dal dizionario, senza doppioni", () => {
    const errori = paroleSconosciute("ciao ciao zibra ZIBRA casa", DIZ);
    assert.deepEqual(errori.map((e) => e.parola), ["zibra"]);
  });

  it("le parole personali contano come conosciute", () => {
    const personali = new Set(["zibra"]);
    assert.deepEqual(paroleSconosciute("zibra casa", DIZ, personali), []);
  });

  it("le parole di una lettera non sono errori", () => {
    assert.deepEqual(paroleSconosciute("a z", DIZ), []);
  });
});

describe("suggerimenti", () => {
  const indice = costruisciIndice(DIZ);

  it("la distanza corta vince: «caxa» suggerisce «casa»", () => {
    assert.equal(suggerimenti("caxa", indice)[0], "casa");
  });

  it("sulle parole corte un solo errore è già il tetto", () => {
    // «soli» a 3 lettere da «sole» sarebbe distanza 2: non deve suggerire
    // un'altra parola come se fosse la stessa.
    const s = suggerimenti("sxy", indice);
    assert.ok(!s.includes("sole"));
  });

  it("non suggerisce mai la parola stessa", () => {
    assert.ok(!suggerimenti("casa", indice).includes("casa"));
  });
});

describe("sostituisci", () => {
  it("rimpiazzo al posto esatto, anche in mezzo al testo", () => {
    const testo = "ciao e caxa";
    const [token] = paroleSconosciute(testo, DIZ);
    assert.equal(sostituisci(testo, token, "casa"), "ciao e casa");
  });
});

describe("le parole personali nel deposito", () => {
  const finto = () => {
    const mappa = new Map<string, string>();
    return {
      getItem: (k: string) => mappa.get(k) ?? null,
      setItem: (k: string, v: string) => void mappa.set(k, v),
    };
  };

  it("aggiunge e rilegge, minuscolo", () => {
    const d = finto();
    aggiungiParolaPersonale("Zibra", d);
    assert.ok(leggiParolePersonali(d).has("zibra"));
    assert.equal(d.getItem(CHIAVE_PERSONALI), "zibra");
  });

  it("un deposito che rifiuta non lancia: il correttore continua", () => {
    const ostinato = {
      getItem: () => null,
      setItem: () => {
        throw new Error("pieno");
      },
    };
    assert.doesNotThrow(() => aggiungiParolaPersonale("zibra", ostinato));
  });
});
