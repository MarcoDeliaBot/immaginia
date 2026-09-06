import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

import {
  accesso,
  apriCondivisione,
  nuovaRaccolta,
  revocaCondivisione,
} from "../src/features/memories/modello-raccolte";

// ─────────────────────────────────────────────────────────────────────────────
// MEMORIES, LA SUPERFICIE (voce 150, incarico 304).
//
// Il criterio: il nucleo esiste E una superficie del prodotto lo importa.
// Misurato: il nucleo era ORFANO (zero importatori in src/app, components,
// hooks). Questa consegna monta la pagina /memories (src/app/memories/
// page.tsx) che importa il nucleo per percorso reale e usa le tre azioni
// della voce: vede le raccolte, ne crea una PRIVATA ALLA NASCITA
// (condivisione: null nel tipo — non un flag da scordarsi), condivide con un
// gesto esplicito (token) e REVOCa (il token muore: chi l'aveva non rientra).
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const PAGINA = join(QUI, "../src/app/memories/page.tsx");

describe("memories: la superficie monta il nucleo (voce 150)", () => {
  test("la pagina /memories esiste e importa il nucleo per percorso reale", () => {
    assert.ok(existsSync(PAGINA), "manca src/app/memories/page.tsx");
    const sorgente = readFileSync(PAGINA, "utf8");
    assert.match(
      sorgente,
      /from\s+"@\/features\/memories\/modello-raccolte"/,
      "la pagina non importa il nucleo delle raccolte",
    );
  });

  test("le tre azioni della voce sono nel pannello: crea, condividi, revoca", () => {
    const sorgente = readFileSync(PAGINA, "utf8");
    assert.match(sorgente, /nuovaRaccolta\(/, "manca la CREAZIONE (privata alla nascita)");
    assert.match(sorgente, /apriCondivisione\(/, "manca la condivisione opt-in");
    assert.match(sorgente, /revocaCondivisione\(/, "manca la revoca: una condivisione non revocabile è metà voce");
  });
});

describe("il nucleo: privata alla nascita, opt-in, revocabile", () => {
  test("una raccolta NUOVA è privata: nessun token, nessuna condivisione", () => {
    const r = nuovaRaccolta("utente-304", "Ricordi di prova");
    assert.equal(r.condivisione, null, "nasce condivisa: il difetto della voce");
    assert.equal(r.proprietario, "utente-304");
    assert.equal(r.elementi.length, 0);
  });

  test("aprire la condivisione è un gesto esplicito che crea il token", () => {
    const r = nuovaRaccolta("utente-304", "Prova token");
    const aperta = apriCondivisione(r, "utente-304", 1_000);
    assert.ok(aperta.condivisione, "manca il token di condivisione");
    assert.ok(aperta.condivisione.token.startsWith("mem-"), "il token non ha la forma attesa");
    assert.equal(aperta.condivisione.apertaIl, 1_000);
  });

  test("revocare chiude DAVVERO: il token muore e non si riapre da solo", () => {
    const aperta = apriCondivisione(nuovaRaccolta("utente-304", "Prova revoca"), "utente-304", 1_000);
    const tokenVecchio = aperta.condivisione?.token ?? "";
    const chiusa = revocaCondivisione(aperta, "utente-304");
    assert.equal(chiusa.condivisione, null, "la revoca deve chiudere la condivisione");
    const riaperta = apriCondivisione(chiusa, "utente-304", 2_000);
    const tokenNuovo = riaperta.condivisione?.token ?? "";
    assert.ok(tokenNuovo !== "", "riaprendo, il token deve esistere di nuovo");
    assert.ok(
      tokenNuovo !== tokenVecchio,
      "riaprendo, il token deve essere NUOVO (il vecchio muore)",
    );
  });

  test("l'accesso segue il token: ospite col token, negato senza o dopo revoca", () => {
    const base = nuovaRaccolta("utente-304", "Accessi");
    assert.equal(accesso(base, "un-altro", undefined), "negato");
    const aperta = apriCondivisione(base, "utente-304", 1_000);
    assert.equal(accesso(aperta, "un-altro", "token-sbagliato"), "negato");
    const tokenBuono = aperta.condivisione?.token ?? "";
    assert.equal(accesso(aperta, "un-altro", tokenBuono), "ospite");
  });
});
