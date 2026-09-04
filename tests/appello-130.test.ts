import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// L'APPELLO DI UN ACCOUNT LIMITATO (voce 163, tranche 0 — incarico 130)
//
// La rotta è in `tickets.ts` perché lì c'è la persistenza che la casa usa
// già (tavola `ticket`, con categoria e stato) e il pannello admin che Marco
// ha già. La prova qui è STRUTTURALE, e il perché è dichiarato: le prove a
// comportamento di questa rotta chiederebbero un database vero, e i mock di
// modulo vivono in chiavi npm fuori territorio. Le ancore che contano:
//  · l'utente NON scrive il proprio id: lo dice la sessione;
//  · il MOTIVO lo legge il server da statoModerazione (chi non è limitato
//    non ha niente da appellare → 400);
//  · UN SOLO appello aperto per utente → 409;
//  · l'etichetta che Marco vede è la categoria «appello».
// ─────────────────────────────────────────────────────────────────────────────

const RADICE = join(dirname(fileURLToPath(import.meta.url)), "..");
const leggi = (rel: string) =>
  readFileSync(join(RADICE, rel), "utf8").replace(/\r\n/g, "\n");

test("la rotta /appello esiste ed è autenticata con l'id dalla SESSIONE", () => {
  const rotta = leggi("src/app/api/[[...route]]/tickets.ts");
  assert.ok(rotta.includes('"/appello"'), "manca la rotta /appello");
  // Il validatore dell'appello NON accetta un userId dal corpo: l'identità la
  // dice la sessione. Prendere l'id dal corpo farebbe firmare l'appello di uno
  // con le mani di un altro.
  const blocco = rotta.slice(rotta.indexOf('"/appello"'), rotta.indexOf("non-limitato"));
  assert.ok(blocco.length > 0, "blocco appello non trovato");
  assert.ok(!/userId\s*:/.test(blocco), "il validatore dell'appello accetta un userId dal corpo");
  assert.match(blocco, /verifyAuth\(\)/, "l'appello senza sessione non è ammesso");
  assert.match(blocco, /c\.get\("authUser"\)/, "l'id non viene letto dalla sessione");
});

test("il motivo lo legge il server, e un secondo appello aperto è 409", () => {
  const rotta = leggi("src/app/api/[[...route]]/tickets.ts");
  assert.match(rotta, /statoModerazione\(me\)/, "il motivo non viene letto da statoModerazione sul server");
  assert.match(rotta, /non-limitato/, "manca il 400 per chi non è limitato");
  assert.match(rotta, /appello-gia-aperto/, "manca il 409 per il secondo appello aperto");
  assert.match(rotta, /status[\s\S]*aperto/, "il controllo dell'appello aperto guarda lo stato del ticket");
});

test("l'etichetta che Marco vede è la categoria «appello», non una tavola nuova", () => {
  const rotta = leggi("src/app/api/[[...route]]/tickets.ts");
  assert.match(rotta, /'appello'/, "manca l'etichetta di categoria");
  assert.doesNotMatch(rotta, /CREATE TABLE/, "l'appello non deve creare tavole (voce 163 tranche 0)");
});

test("il form d'appello esiste e chiama il canale; le chiavi ci sono nelle 36 lingue", () => {
  const form = leggi("src/features/projects/appello-form.tsx");
  assert.match(form, /tickets\.appello/, "il form non chiama la rotta /appello");
  assert.match(form, /maxLength=\{1000\}/, "il testo libero non è limitato a 1000 caratteri");

  const dizionari = readdirSync(join(RADICE, "src/lib/i18n")).filter((f) => /^[a-z]{2}\.ts$/.test(f));
  assert.ok(dizionari.length >= 36, `dizionari attesi ≥36, trovati ${dizionari.length}`);
  const senza = dizionari.filter((f) => {
    const s = leggi(`src/lib/i18n/${f}`);
    return !s.includes("moderazione.appello.titolo") || !s.includes("moderazione.appello.ricevuto");
  });
  assert.deepEqual(senza, [], `chiavi dell'appello mancanti in: ${senza.join(", ")}`);
});
