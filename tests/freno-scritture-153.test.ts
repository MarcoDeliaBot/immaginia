import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

import { frenoScrittura } from "../src/lib/server/freno-scritture";

// ─────────────────────────────────────────────────────────────────────────────
// IL CRICCHETTO DELLA 153 (voce 10, tranche 0: il freno sulle scritture).
//
// Il conto della lettera (35 = 35) nasceva da un grep largo che prendeva anche
// i `.delete(tabella)` di drizzle: le mutazioni-ROTTA vere sono 33 sulla base
// di questa catena (claude/148-rotte-delle-versioni), di cui 1 — POST
// /:id/versioni di projects — è già frenata dal 148. I freni nuovi sono 32.
// Qui il conto si legge per file (regola 7: la misura finale è la mia).
//
// Le prove dinamiche (folders, notes, projects) girano al livello della
// decisione con il banco finto: la (N+1)-esima scrittura dello stesso utente
// nel minuto è la 429 nella forma di `social.ts` ({error, retryAfter}), un
// ALTRO utente nello stesso minuto passa (la chiave è per utente), e con
// RATE_LIMIT_STORE assente il banco non viene nemmeno toccato (spia, 0.8).
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const ROTTE = join(QUI, "..", "src", "app", "api", "[[...route]]");

const TABELLA = [
  { file: "projects", rotta: "projects", n: 300, mutazioni: 8, frenate: 7, giaFrenate: 1 },
  { file: "folders", rotta: "folders", n: 60, mutazioni: 3, frenate: 3, giaFrenate: 0 },
  { file: "brand", rotta: "brand", n: 60, mutazioni: 4, frenate: 4, giaFrenate: 0 },
  { file: "team", rotta: "team", n: 60, mutazioni: 4, frenate: 4, giaFrenate: 0 },
  { file: "social-collections", rotta: "social-collections", n: 60, mutazioni: 4, frenate: 4, giaFrenate: 0 },
  // 220 (voce 298): la quarta mutazione è POST /messages/:id/segnala, frenata
  // dal contatore CONDIVISO delle segnalazioni social (`socialMutationLimit(
  // "report")`) — un budget solo per chi segnala, non due.
  { file: "social-messages", rotta: "social-messages", n: 60, mutazioni: 4, frenate: 3, giaFrenate: 0 },
  { file: "notes", rotta: "notes", n: 60, mutazioni: 3, frenate: 3, giaFrenate: 0 },
  { file: "portfolio", rotta: "portfolio", n: 60, mutazioni: 4, frenate: 4, giaFrenate: 0 },
];

const eRotta = (riga: string, sotto?: string): boolean =>
  /^\s*(?:app\.(?:get|post|delete|patch|put)|\.(?:get|post|delete|patch|put))\(\s*"/.test(riga) ||
  (/^\s*(?:app\.(?:get|post|delete|patch|put)|\.(?:get|post|delete|patch|put))\(\s*$/.test(riga) && /^\s*"/.test(sotto ?? ""));

const eMutazione = (riga: string): boolean =>
  /^\s*(?:app\.(?:post|delete|patch|put)|\.(?:post|delete|patch|put))\(/.test(riga);

const contaMutazioni = (testo: string): number => {
  const righe = testo.split("\n");
  let n = 0;
  for (let i = 0; i < righe.length; i++) {
    if (eMutazione(righe[i]) && eRotta(righe[i], righe[i + 1])) n++;
  }
  return n;
};

const contaFreni = (testo: string): number =>
  (testo.match(/frenoScrittura\(/g) ?? []).length +
  (testo.match(/consumeRateLimitCondiviso\(/g) ?? []).length +
  // 220: anche il freno social è un freno — contatore in memoria, per utente
  // e per azione, 429 nella stessa forma. Chi lo scrive non sta scrivendo
  // «senza freno»: conta come le altre.
  (testo.match(/socialMutationLimit\(/g) ?? []).length;

describe("freno sulle scritture (153): il cricchetto statico", () => {
  test("per ognuna delle 8: mutazioni-rotta = chiamate al freno, elenco per file", () => {
    const viste: string[] = [];
    let totale = 0;
    for (const r of TABELLA) {
      const testo = readFileSync(join(ROTTE, `${r.file}.ts`), "utf8");
      const m = contaMutazioni(testo);
      const f = contaFreni(testo);
      assert.equal(
        f,
        m,
        `${r.file}.ts: ${m} mutazioni ma ${f} freni — chi scrive senza freno si vede`,
      );
      assert.equal(m, r.mutazioni, `${r.file}.ts: le mutazioni sono cambiate (attese ${r.mutazioni})`);
      const frenate = testo.split(`frenoScrittura("${r.rotta}"`).length - 1;
      assert.equal(frenate, r.frenate, `${r.file}.ts: attese ${r.frenate} frenate, trovate ${frenate}`);
      assert.equal(
        testo.split(`, ${r.n}, getDbTx)`).length - 1,
        r.frenate,
        `${r.file}.ts: il tetto di ${r.n}/min non è su tutte le frenate`,
      );
      // la 429 nella forma di social.ts, a ogni frenata
      assert.equal(
        testo.split("if (muro) return c.json(muro, 429);").length - 1,
        r.frenate,
        `${r.file}.ts: la 429 non è su tutte le frenate`,
      );
      if (r.giaFrenate === 0) {
        assert.ok(!testo.includes("consumeRateLimitCondiviso("), `${r.file}.ts: freno estraneo?`);
      }
      assert.ok(
        testo.includes('import { frenoScrittura } from "@/lib/server/freno-scritture";'),
        `${r.file}.ts: manca l'import del freno scritture`,
      );
      assert.ok(testo.includes('from "@/db/drizzle-tx"'), `${r.file}.ts: manca getDbTx`);
      viste.push(`${r.file}=${m}/${f}`);
      totale += r.frenate;
    }
    assert.equal(
      totale,
      32,
      `le frenate nuove devono essere 32 (33 mutazioni - 1 del 148), trovate ${totale}`,
    );
  });

  test("la chiave del freno è per utente e per rotta (si legge nell'helper)", () => {
    const helper = readFileSync(
      join(QUI, "..", "src", "lib", "server", "freno-scritture.ts"),
      "utf8",
    );
    assert.match(helper, /`\$\{rotta\}-write:\$\{userId\}`/, "la chiave non è `<rotta>-write:<userId>`");
    assert.match(helper, /60_000/, "la finestra non è il minuto");
  });
});

describe("freno sulle scritture (153): la dinamica, con il banco finto", () => {
  test("folders: le 60 dell'utente A passano, la 61ª è la 429, l'utente B passa", async () => {
    delete process.env.RATE_LIMIT_STORE;
    let bancoToccato = false;
    const getDbFinto = async () => {
      bancoToccato = true;
      throw new Error("il banco non va toccato in memoria");
    };
    for (let i = 0; i < 60; i++) {
      const esito = await frenoScrittura("folders", "utente-a", 60, getDbFinto);
      assert.equal(esito, null, `la ${i + 1}ª scrittura dentro il tetto non passa`);
    }
    const sforata = await frenoScrittura("folders", "utente-a", 60, getDbFinto);
    assert.ok(sforata, "la scrittura che sfora deve essere frenata");
    assert.equal(sforata.error, "rate-limit", "la forma della 429 è quella di social.ts");
    assert.ok(sforata.retryAfter >= 1, "manca il retryAfter della 429");
    const altro = await frenoScrittura("folders", "utente-b", 60, getDbFinto);
    assert.equal(altro, null, "la chiave non è per utente: B paga il conto di A");
    assert.equal(bancoToccato, false, "con RATE_LIMIT_STORE assente il banco non si tocca");
  });

  test("notes: uguale, con il suo tetto di 60 al minuto", async () => {
    delete process.env.RATE_LIMIT_STORE;
    const getDbFinto = async () => {
      throw new Error("il banco non va toccato in memoria");
    };
    for (let i = 0; i < 60; i++) {
      const esito = await frenoScrittura("notes", "utente-c", 60, getDbFinto);
      assert.equal(esito, null);
    }
    const sforata = await frenoScrittura("notes", "utente-c", 60, getDbFinto);
    assert.ok(sforata && sforata.retryAfter >= 1, "la 61ª deve essere la 429 con retryAfter");
    const altro = await frenoScrittura("notes", "utente-d", 60, getDbFinto);
    assert.equal(altro, null, "la chiave non è per utente");
  });

  test("projects è frenata a 300/min: 300 passano, la 301ª no", async () => {
    delete process.env.RATE_LIMIT_STORE;
    const getDbFinto = async () => {
      throw new Error("il banco non va toccato in memoria");
    };
    for (let i = 0; i < 300; i++) {
      const esito = await frenoScrittura("projects", "autore", 300, getDbFinto);
      assert.equal(esito, null);
    }
    const sforata = await frenoScrittura("projects", "autore", 300, getDbFinto);
    assert.ok(sforata, "la 301ª deve essere frenata");
  });
});
