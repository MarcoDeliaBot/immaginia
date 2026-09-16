import assert from "node:assert/strict";
import { test } from "node:test";

import { normalizzaKit } from "../src/features/brand/brand-kit";
import {
  VERSIONE_FILE_TEMA,
  leggiFileTema,
  serializzaFileTema,
} from "../src/features/brand/tema-file";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 126, TRANCHE 1 — L'ESPORTAZIONE È SOLO TEMA.
//
// La lettera: «nessun dato personale dentro il file esportato». Il kit
// dell'account porta anche i contatti (email, telefono, sito) e il riferimento
// al logo caricato: qui si pretende che il FILE non li contenga, e che il tema
// (nome, colori, font) torni identico alla rilettura.
// ─────────────────────────────────────────────────────────────────────────────

const KIT_COMPLETO = normalizzaKit({
  nome: "Bar Sole",
  logoUrl: "https://utente.example/file/logo-privato.png",
  colori: ["#0F172A", "#F59E0B", "#FFFFFF"],
  fontTitoli: "Playfair Display",
  fontTesto: "Inter",
  email: "titolare@barsole.test",
  telefono: "+39 000 0000000",
  sito: "https://barsole.test",
});

test("126 t1: il file esportato NON contiene email, telefono, sito né il logo", () => {
  const file = serializzaFileTema(KIT_COMPLETO, new Date("2026-09-15T00:00:00Z"));
  assert.ok(!file.includes("titolare@barsole.test"), "l'email non viaggia nel file");
  assert.ok(!file.includes("+39 000 0000000"), "il telefono non viaggia nel file");
  assert.ok(!file.includes("barsole.test\""), "il sito non viaggia nel file");
  assert.ok(!file.includes("logo-privato.png"), "il riferimento al logo non viaggia nel file");
  assert.ok(!file.includes("logoUrl\": \""), "logoUrl è null, non un indirizzo");
});

test("126 t1: il file porta la versione in testa, la data e il TEMA", () => {
  const file = serializzaFileTema(KIT_COMPLETO, new Date("2026-09-15T00:00:00Z"));
  const corpo = JSON.parse(file);
  assert.equal(corpo.versione, VERSIONE_FILE_TEMA);
  assert.equal(corpo.esportatoIl, "2026-09-15T00:00:00.000Z");
  assert.deepEqual(corpo.kit.colori, ["#0f172a", "#f59e0b", "#ffffff"]);
  assert.equal(corpo.kit.fontTitoli, "Playfair Display");
  assert.equal(corpo.kit.fontTesto, "Inter");
  assert.equal(corpo.kit.nome, "Bar Sole");
});

test("126 t1: la rilettura torna il tema, i contatti non esistono nel file", () => {
  const esito = leggiFileTema(JSON.parse(serializzaFileTema(KIT_COMPLETO)));
  assert.ok(esito.ok);
  if (!esito.ok) return;
  assert.equal(esito.kit.nome, "Bar Sole");
  assert.deepEqual(esito.kit.colori, ["#0f172a", "#f59e0b", "#ffffff"]);
  assert.equal(esito.kit.email, null);
  assert.equal(esito.kit.telefono, null);
  assert.equal(esito.kit.sito, null);
});

test("126 t1: un file VECCHIO (con i contatti dentro) si legge ancora", () => {
  const vecchio = {
    versione: 1,
    esportatoIl: "2026-09-06T00:00:00.000Z",
    kit: { ...JSON.parse(JSON.stringify(KIT_COMPLETO)) },
  };
  const esito = leggiFileTema(vecchio);
  assert.ok(esito.ok);
  if (!esito.ok) return;
  assert.equal(esito.kit.nome, "Bar Sole");
  assert.deepEqual(esito.kit.colori, KIT_COMPLETO.colori);
});
