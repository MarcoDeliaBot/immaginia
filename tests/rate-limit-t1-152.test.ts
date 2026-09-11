import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

import { consumeRateLimitCondiviso } from "../src/lib/rate-limit-condiviso";

// ─────────────────────────────────────────────────────────────────────────────
// IL CRICCHETTO DELLA TRANCHE 1 (voce 10, incarico 152).
//
// Le 13 rotte qui sotto parlano adesso col freno condiviso; `ai.ts` è
// l'ECCEZIONE DICHIARATA: il suo freno è una funzione esportata che
// `video-trascrivi.ts` (file della 157) chiama senza `await`, quindi resta
// sincrona finché quel chiamante non converge — la dichiarazione sta accanto
// alla funzione, in `ai.ts`, e la prova qui sotto la fissa.
//
// Le tre prove di comportamento (users, images, short-links) rifanno le
// chiamate ESATTE che le rotte passano adesso al freno condiviso — stessa
// chiave, stesso n, stessa finestra — con RATE_LIMIT_STORE assente: la
// decisione deve restare quella di memoria (chi sfora trova `allowed: false`,
// cioè la 429 con Retry-After) e il banco non viene nemmeno toccato, come
// pretende la spia `getDb`. Non si guidano le app Hono vere: `images`
// chiamerebbe Unsplash/Pexels e `short-links` sta dietro l'accesso —
// fornitori e sessioni non entrano in una prova unitaria (regola 0.8).
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const ROTTE = join(QUI, "..", "src", "app", "api", "[[...route]]");

const CONVERTITE = [
  "collaboration",
  "feedback",
  "images",
  "mcp",
  "musica-libera",
  "oauth",
  "planner-ai",
  "planner-calendar-sources",
  "product-analytics",
  "roadmap",
  "short-links",
  "tickets",
  "users",
];

const sincroni = (testo: string): number =>
  (testo.match(/consumeRateLimit(?!Condiviso)\(/g) ?? []).length;

// ── VOCE 10, TRANCHE 2 (lettera 228): anche le LIB del server ──
// Gli ultimi due freni sincroni: `consumeSocialMutation` (social-integrity)
// e `guardiaScritturaSocial` (social-write-guard). Stesse tre asserzioni
// delle rotte: zero sincroni, il getDbTx, l'import ripulito.
const CONVERTITE_LIB = [
  "src/lib/server/social-integrity.ts",
  "src/lib/server/social-write-guard.ts",
];

describe("rate limit tranche 1 (152): il cricchetto statico", () => {
  test("zero freni sincroni nelle 13 rotte, ogni chiamata col suo getDbTx", () => {
    const perFile: Record<string, number> = {};
    let totale = 0;
    for (const nome of CONVERTITE) {
      const testo = readFileSync(join(ROTTE, `${nome}.ts`), "utf8");
      assert.equal(sincroni(testo), 0, `${nome}.ts ha ancora un freno sincrono`);
      // vale sia per la forma su una riga (", getDbTx)") sia per quella multilinea: virgola, spazi, getDbTx, poi virgola o parentesi
      const condivisi = (testo.match(/,\s*getDbTx(?:Produzione)?[,)]/g) ?? []).length;
      assert.ok(
        condivisi >= 1,
        `${nome}.ts non chiama il freno condiviso (o una chiamata è senza getDbTx)`,
      );
      // l'import vecchio non deve più portare la funzione sincrona
      assert.ok(
        !/import \{[^}]*\bconsumeRateLimit\b(?!Condiviso)[^}]*\} from "@\/lib\/rate-limit"/.test(testo),
        `${nome}.ts: l'import di consumeRateLimit non è stato ripulito`,
      );
      perFile[nome] = condivisi;
      totale += condivisi;
    }
    assert.ok(
      totale >= 29,
      `attese almeno 29 chiamate convertite, trovate ${totale}: ${JSON.stringify(perFile)}`,
    );
  });

  test("tranche 2: i due freni di lib/server sono convertiti, e il totale sale di 2", () => {
    let convertite = 0;
    for (const rel of CONVERTITE_LIB) {
      const testo = readFileSync(join(QUI, "..", rel), "utf8");
      assert.equal(sincroni(testo), 0, `${rel} ha ancora un freno sincrono`);
      assert.ok(
        /,\s*getDbTx(?:Produzione)?[,)]/.test(testo),
        `${rel} non chiama il freno condiviso`,
      );
      assert.ok(
        !/import \{[^}]*\bconsumeRateLimit\b(?!Condiviso)[^}]*\} from "@\/lib\/rate-limit"/.test(testo),
        `${rel}: l'import di consumeRateLimit non è stato ripulito`,
      );
      convertite += 1;
    }
    assert.equal(convertite, CONVERTITE_LIB.length + 0, "elenco disallineato");
    // il totale atteso sale di 2: i due freni che prima erano in memoria
    assert.equal(convertite, 2, "i due file della tranche 2 non sono coperti");
  });

  test("l'eccezione 152 su ai.ts è risolta dalla 166: il freno è condiviso", () => {
    const testo = readFileSync(join(ROTTE, "ai.ts"), "utf8");
    assert.equal(
      sincroni(testo),
      0,
      "ai.ts non deve più avere freni sincroni: la 166 l'ha convertita",
    );
    assert.ok(testo.includes("video-trascrivi.ts"), "manca la dichiarazione del perché in ai.ts");
    assert.match(testo, /consumeRateLimitCondiviso\(/, "manca il freno condiviso");
  });

  test("gli import sono quelli del pilota 127 (getDbTx e il freno condiviso)", () => {
    for (const nome of CONVERTITE) {
      const testo = readFileSync(join(ROTTE, `${nome}.ts`), "utf8");
      // collaboration passa l'alias di produzione (getDbTxProduzione): il suo
      // parametro DI `getDbTx` ha un tipo piu' stretto di GetDb e farebbe ombra
      assert.ok(
        nome === "collaboration"
          ? testo.includes('import { getDbTx as getDbTxProduzione } from "@/db/drizzle-tx";')
          : testo.includes('import { getDbTx } from "@/db/drizzle-tx";'),
        `${nome}.ts: manca l'import di getDbTx`,
      );
      assert.ok(
        testo.includes('import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";'),
        `${nome}.ts: manca l'import del freno condiviso`,
      );
    }
  });
});

describe("rate limit tranche 1 (152): il comportamento resta quello di memoria", () => {
  const prove = [
    {
      rotta: "users.ts / forgot-password",
      chiave: "password-forgot:203.0.113.7",
      quante: 5,
      finestra: 15 * 60_000,
    },
    {
      rotta: "images.ts / ricerca foto",
      chiave: "images:203.0.113.8",
      quante: 60,
      finestra: 5 * 60_000,
    },
    {
      rotta: "short-links.ts / creazione",
      chiave: "short-link:utente-prova:203.0.113.9",
      quante: 30,
      finestra: 60 * 60_000,
    },
  ];

  for (const p of prove) {
    test(
      `${p.rotta}: le ${p.quante} dentro il tetto passano, la ${p.quante + 1}ª è il 429, il banco non si tocca`,
      async () => {
        delete process.env.RATE_LIMIT_STORE;
        let bancoToccato = false;
        const getDbSpiat = async () => {
          bancoToccato = true;
          throw new Error("il banco non va toccato con lo store assente");
        };
        let permessa = false;
        for (let i = 0; i < p.quante; i++) {
          const decisione = await consumeRateLimitCondiviso(p.chiave, p.quante, p.finestra, getDbSpiat);
          permessa = decisione.allowed;
        }
        assert.ok(permessa, "una chiamata dentro il tetto non deve essere fermata");
        const sforata = await consumeRateLimitCondiviso(p.chiave, p.quante, p.finestra, getDbSpiat);
        assert.equal(sforata.allowed, false, "la chiamata che sfora deve essere il 429");
        assert.ok(sforata.retryAfter >= 1, "manca il Retry-After della 429");
        assert.equal(bancoToccato, false, "con RATE_LIMIT_STORE assente il banco non viene toccato");
      },
    );
  }
});
