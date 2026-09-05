import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";
import type { Context } from "hono";

import { enforceAiRateLimit } from "../src/app/api/[[...route]]/ai";

// ─────────────────────────────────────────────────────────────────────────────
// LA ROTTA AI SUL FRENO CONDIVISO (166): l'ultimo rifugio del freno
// per-istanza è convertito. Qui si prova il comportamento VERO di
// `enforceAiRateLimit` con un contesto finto: sotto il limite passa (null),
// sopra il limite risponde la 429 con `retryAfter` — la stessa forma che le
// rotte del pannello consumano da sempre. In memoria: mai il database, mai il
// fornitore (0.8).
//
// Il tetto globale delle rotte openrouter è quello STESSO di outpaint e
// magic-eraser (stessa funzione `tettoGlobaleRaggiunto`, stessa risposta
// «quota-ai» con usate/quota/piano): la decisione pura è già provata in
// tests/tetto-collegato-120.test.ts — qui si fissa il CABLAGGIO (cricchetto).
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const AI = join(QUI, "..", "src", "app", "api", "[[...route]]", "ai.ts");

/** Un contesto finto che registra le intestazioni e restituisce le risposte. */
const contesto = () => {
  const intestazioni: Record<string, string> = {};
  const finto = {
    req: { raw: { headers: new Headers() } },
    header: (nome: string, valore: string) => {
      intestazioni[nome] = valore;
    },
    json: (corpo: unknown, stato = 200) => ({ corpo, stato }),
  };
  return { c: finto as unknown as Context, intestazioni };
};

describe("rate-limit della rotta AI (166): il freno convertito", () => {
  test("sotto il limite: passa (null) e porta il contatore nell'intestazione", async () => {
    const { c, intestazioni } = contesto();
    const esito = await enforceAiRateLimit(c, "remove-bg-166", 10);
    assert.equal(esito, null, "dentro il tetto la richiesta passa");
    assert.ok(
      intestazioni["X-RateLimit-Remaining"] !== undefined,
      "manca X-RateLimit-Remaining",
    );
  });

  test("oltre il limite: la 429 nella forma di casa (data null + retryAfter)", async () => {
    const { c } = contesto();
    let ultimo: { corpo: { error?: string; retryAfter?: number }; stato: number } | null = null;
    for (let i = 0; i < 11; i++) {
      const esito = (await enforceAiRateLimit(c, "remove-bg-166-b", 10)) as unknown as {
        corpo?: { error?: string; retryAfter?: number };
        stato?: number;
      } | null;
      if (esito !== null) {
        ultimo = {
          corpo: esito.corpo ?? {},
          stato: esito.stato ?? 0,
        };
      }
    }
    assert.ok(ultimo, "la chiamata oltre il tetto deve essere 429");
    assert.equal(ultimo.stato, 429, "la chiamata oltre il tetto deve essere 429");
    assert.equal(ultimo.corpo.error, "rate-limit");
    assert.ok((ultimo.corpo.retryAfter ?? 0) >= 1, "manca il retryAfter");
  });

  test("scope diversi hanno tetti separati", async () => {
    const { c } = contesto();
    await enforceAiRateLimit(c, "scope-a-166", 1);
    const esito = await enforceAiRateLimit(c, "scope-b-166", 1);
    assert.equal(esito, null, "chiavi diverse non si devono pestare i piedi");
  });
});

describe("rate-limit della rotta AI (166): il cricchetto statico", () => {
  const AI = readFileSync(AI_PERCORSO(), "utf8");

  function AI_PERCORSO(): string {
    return join(QUI, "..", "src", "app", "api", "[[...route]]", "ai.ts");
  }

  test("zero freni sincroni: il vecchio consumeRateLimit è sparito", () => {
    const sincroni = (AI.match(/consumeRateLimit(?!Condiviso)\(/g) ?? []).length;
    assert.equal(sincroni, 0, `restano ${sincroni} chiamate sincrone in ai.ts`);
  });

  test("il freno è async e condiviso, con i 12 siti in await", () => {
    assert.match(AI, /export const enforceAiRateLimit = async \(/);
    assert.equal(
      AI.split("await enforceAiRateLimit(").length - 1,
      12,
      "i siti di chiamata devono essere 12, tutti in await",
    );
    assert.ok(
      AI.includes("consumeRateLimitCondiviso(") && AI.includes("`ai:${scope}:${ip}`"),
      "manca la chiave condivisa ai:<scope>:<ip>",
    );
  });

  test("il tetto: le rotte care guardano tettoGlobaleRaggiunto come le rotte fal", () => {
    // 4 esistenti (remove-bg, generate-image ×2, magic-eraser) + 6 openrouter
    const varchi = AI.split("tettoGlobaleRaggiunto(utenteId)").length - 1;
    assert.equal(varchi, 10, `attesi 10 varchi del tetto, trovati ${varchi}`);
    // la risposta è la stessa forma «quota-ai» delle rotte fal (outpaint/segmenta)
    const rifiuti = AI.split('error: "quota-ai"').length - 1;
    assert.ok(rifiuti >= 10, `attesi almeno 10 rifiuti quota-ai, trovati ${rifiuti}`);
  });

  test("il freno e il tetto sono nella stessa sequenza: il tetto dopo il freno", () => {
    // su ciascuna delle rotte fal il tetto viene DOPO il freno a raffica:
    // stessa legge anche per le rotte openrouter convertite
    const primoFreno = AI.indexOf("await enforceAiRateLimit(c,");
    const primoTetto = AI.indexOf("tettoGlobaleRaggiunto(utenteId)");
    assert.ok(primoFreno > 0 && primoTetto > primoFreno, "l'ordine freno → tetto è cambiato");
  });
});
