import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { Context } from "hono";

import { FRENO_ZERO_CREDITI_GIORNO } from "../src/features/ai/quota";
import { bloccoQuota } from "../src/lib/server/blocco-quota";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 421 — IL FRENO DELLE OPERAZIONI A ZERO CREDITI (Marco, 18/9).
//
// trascrivi-audio, traduzione-immagine e canvas-ai valgono 0 crediti ma non
// sono illimitate: 500 chiamate al giorno per persona. 499 passano, la
// cinquecentesima passa, la TENTATA 501ª trova il muro — lo stesso 429 del
// giorno, con la chiave `ai.muro.giorno`. Le operazioni che PESANO non
// conoscono questo freno: la loro misura è la quota in crediti.
// ─────────────────────────────────────────────────────────────────────────────

const contesto = () => {
  const header: Record<string, string> = {};
  const c = {
    header: (nome: string, valore: string) => { header[nome] = valore; },
    get: (chiave: string) =>
      chiave === "authUser" ? { token: { id: "u1" } } : undefined,
    json: async (body: unknown, status?: number) => ({ status, json: async () => body }),
  } as unknown as Context;
  return { c, header };
};

const app = async (
  operazione: Parameters<typeof bloccoQuota>[1],
  fatteOggi: number,
) => {
  const { c, header } = contesto();
  const esito = await bloccoQuota(c, operazione, {
    lettura: async () => ({ piano: "gratis", usate: 0, usateOggi: 0 }),
    interruttore: async () => ({ acceso: true }),
    conteggioZeroCreditiOggi: async () => fatteOggi,
  });
  return { esito, header };
};

describe("il freno 500/giorno delle operazioni a zero crediti (lettera 421)", () => {
  test("499 chiamate oggi: la richiesta passa (la n. 500 è ancora sua)", async () => {
    const { esito } = await app("trascrivi-audio", 499);
    assert.equal(esito ?? null, null);
  });

  test(`500 chiamate oggi: il muro ferma la tentata ${FRENO_ZERO_CREDITI_GIORNO + 1}ª`, async () => {
    const { esito } = await app("trascrivi-audio", 500);
    assert.equal(esito?.status, 429);
    const corpo = await (esito as unknown as { json: () => Promise<Record<string, unknown>> }).json();
    assert.equal(corpo.error, "quota-ai-giorno");
    assert.equal(corpo.finestra, "giorno");
    assert.equal(corpo.usate, 500);
    assert.equal(corpo.quota, FRENO_ZERO_CREDITI_GIORNO);
    assert.ok(!Number.isNaN(Date.parse(String(corpo.sbloccaAlle))), "sbloccaAlle ISO valido");
  });

  test("il freno vale per TUTTE le tre operazioni a zero crediti", async () => {
    for (const op of ["trascrivi-audio", "traduzione-immagine", "canvas-ai"] as const) {
      const { esito } = await app(op, 501);
      assert.equal(esito?.status, 429, `il freno ferma ${op}`);
    }
  });

  test("un'operazione che PESA non vede il freno, per quanto ne abbia fatte oggi", async () => {
    const { esito } = await app("generate-image", 999);
    assert.equal(esito ?? null, null, "il peso della generate-image è la quota in crediti, non il freno");
  });
});
