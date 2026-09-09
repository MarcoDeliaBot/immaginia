import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  VistaRegistroCompleto,
  righeCompleteDa,
} from "../src/app/admin/generazioni/vista";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 331 — IL REGISTRO COMPLETO DELLE GENERAZIONI.
//
// Comportamentale sulla vista pura: le righe del registro completo mostrano
// chi, quando, operazione, modello, esito e costo; il vuoto ha un messaggio
// suo. Strutturale sulla migrazione v69: la tabella è append-only (CREATE
// TABLE, niente UPDATE né DELETE) e il writer non lancia mai.
// ─────────────────────────────────────────────────────────────────────────────

test("331: le righe del registro completo si normalizzano senza sorprese", () => {
  const righe = righeCompleteDa([
    {
      quando: "2026-09-09 10:00",
      chi: "marco@example.com",
      operazione: "generate-image",
      modello: "hf-router",
      esito: "ok",
      costo: null,
      dettaglio: "",
    },
    {
      quando: "2026-09-09 10:05",
      chi: "utente-senza-account",
      operazione: "outpaint",
      modello: "fal-ai/flux-pro/v1/fill",
      esito: "errore",
      costo: "0.0500",
      dettaglio: "fal.ai: quota finita",
    },
  ]);
  assert.equal(righe.length, 2);
  assert.equal(righe[1]!.esito, "errore");
  assert.equal(righe[1]!.costo, "0.0500");
  const pagina = renderToStaticMarkup(
    createElement(VistaRegistroCompleto, { righe }),
  );
  assert.match(pagina, /Registro completo delle generazioni/);
  assert.match(pagina, /Append-only/);
});

test("331: il registro vuoto dice la verità invece di sparire", () => {
  const pagina = renderToStaticMarkup(
    createElement(VistaRegistroCompleto, { righe: [] }),
  );
  assert.match(pagina, /Il registro completo è vuoto/);
});

test("331: la migrazione v69 è APPEND-ONLY (mai UPDATE o DELETE)", () => {
  const migrazioni = readFileSync(
    new URL("../src/lib/server/admin-migrations.ts", import.meta.url),
    "utf8",
  );
  const inizio = migrazioni.indexOf("const v69 = async () => {");
  const fine = migrazioni.indexOf("const v69", inizio) >= 0
    ? migrazioni.indexOf("\n//", inizio + 10)
    : -1;
  const blocco = migrazioni.slice(inizio, fine > 0 ? fine : undefined);
  assert.ok(blocco.includes("CREATE TABLE IF NOT EXISTS \"generazione_ai\""));
  assert.doesNotMatch(blocco, /UPDATE|DELETE|DROP/i);
  // e la catena la chiama
  assert.match(migrazioni, /await v69\(\)/);
});

test("331: il writer del registro non lancia e non tocca niente fuori dalla tabella", async () => {
  const sorgente = readFileSync(
    new URL("../src/lib/server/registro-generazioni.ts", import.meta.url),
    "utf8",
  );
  assert.match(sorgente, /INSERT INTO "generazione_ai"/);
  assert.doesNotMatch(sorgente, /UPDATE "generazione_ai"|DELETE FROM "generazione_ai"/);
  assert.match(sorgente, /\} catch \{/);
});
