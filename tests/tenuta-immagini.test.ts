import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import { IMAGE_RATIOS } from "../src/lib/image-prompt";
import type { Misura } from "../src/lib/proporzioni-immagine";
import { consegnaImmagine, type DipendenzeConsegna } from "../src/lib/server/consegna-immagine";
import { ridDeterministico } from "../src/lib/server/immagini-generate";

const leggi = (rel: string) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

const ORIZZONTALE = IMAGE_RATIOS.find((r) => r.id === "orizzontale")!;

const immagineVera = (width: number, height: number): Promise<Buffer> =>
  sharp({
    create: { width, height, channels: 3, background: { r: 12, g: 24, b: 48 } },
  })
    .png()
    .toBuffer();

// ⚠️ RISCRITTE SUL CONTRATTO VIGENTE, NON INDEBOLITE (riconciliazione 17/8).
// Queste prove nascono contro la prima forma di `consegnaImmagine`, che diceva
// l'esito con un campo `tenutaErrore` e riceveva `conserva` a quattro
// argomenti. Il ramo della riprova ha portato la forma definitiva — chiave di
// idempotenza decisa a monte, ricevuta firmata, `conservazione` al posto di
// `tenutaErrore` — e i due contratti non possono coesistere in una funzione
// sola. Quello che ciascuna prova AFFERMA è rimasto identico: l'immagine esce
// comunque, il guasto si vede, lo spazio finito si distingue da un errore
// generico, e la riuscita non aggiunge rumore.
const CHIAVE = "1f1e07f0-6a3e-4c31-9f5b-3b0f0c2d4a77";

const dipendenze = (
  conserva: DipendenzeConsegna["conserva"],
): DipendenzeConsegna => ({
  misura: (bytes) => import("../src/lib/server/misura-immagine").then((m) => m.misuraImmagine(bytes)),
  conserva,
  conta: async () => {},
  firmaRicevuta: () => "ricevuta-finta",
});

const richiesta = (dati: Buffer) => ({
  dati,
  contentType: "image/png",
  prompt: "x",
  chiesta: ORIZZONTALE,
  chiaveConservazione: CHIAVE,
});

test("131: la chiave deterministica è stabile per contenuto e diversa per file diversi", () => {
  const a = Buffer.from("gli stessi byte");
  const b = Buffer.from("gli stessi byte");
  const c = Buffer.from("byte diversi");
  assert.equal(ridDeterministico(a), ridDeterministico(b));
  assert.notEqual(ridDeterministico(a), ridDeterministico(c));
  assert.match(ridDeterministico(a), /^[0-9a-f]{64}$/);
});

test("131: un errore di conservazione non fa perdere l'immagine, e si VEDE", async () => {
  const dati = await immagineVera(1216, 688);
  const esito = await consegnaImmagine(
    richiesta(dati),
    dipendenze(async () => ({ stato: "fallita", motivo: "spazio-non-disponibile" })),
  );
  assert.equal(esito.stato, "consegnata");
  if (esito.stato !== "consegnata") return;
  // l'immagine è consegnata lo stesso: la promessa della voce
  assert.ok(esito.corpo.data.startsWith("data:image/png;base64,"));
  assert.equal("tenuta" in esito.corpo, false);
  assert.deepEqual(esito.corpo.conservazione, {
    stato: "fallita",
    motivo: "spazio-non-disponibile",
    ricevuta: "ricevuta-finta",
  });
});

test("131: lo spazio finito si dice per quello che è, non come errore generico", async () => {
  const dati = await immagineVera(1216, 688);
  const esito = await consegnaImmagine(
    richiesta(dati),
    dipendenze(async () => ({ stato: "fallita", motivo: "spazio-pieno" })),
  );
  if (esito.stato !== "consegnata") throw new Error("attesa una consegna");
  // il motivo resta DISTINTO da un guasto qualunque: è la cosa che la prova afferma
  assert.equal(esito.corpo.conservazione?.motivo, "spazio-pieno");
  assert.notEqual(esito.corpo.conservazione?.motivo, "imprevisto");
});

test("131: quando invece va, la risposta resta quella di sempre", async () => {
  const dati = await immagineVera(1216, 688);
  const esito = await consegnaImmagine(
    richiesta(dati),
    dipendenze(async () => ({ stato: "conservata", indirizzo: "/api/files/k.png" })),
  );
  if (esito.stato !== "consegnata") throw new Error("attesa una consegna");
  assert.equal(esito.corpo.tenuta, "/api/files/k.png");
  assert.equal("conservazione" in esito.corpo, false);
});

test("131: la riprova esiste, non consuma quota e l'Admin la vede", () => {
  const rotta = leggi("src/app/api/[[...route]]/ai.ts");
  assert.match(rotta, /"\/generate-image\/conserva"/);
  // mai un nuovo addebito: dentro la rotta di riprova non c'è conto di quota
  const corpo = rotta.slice(rotta.indexOf('"/generate-image/conserva"'), rotta.indexOf('"/generate-image",'));
  assert.doesNotMatch(corpo, /segnaOperazione|quotaEsaurita/);
  assert.match(corpo, /deterministica: true/);
  // l'errore arriva dove l'Admin lo vede
  assert.match(rotta, /generate-image-tenuta-fallita/);
});

test("131: la pagina lo dice con parole chiare e offre la riprova", () => {
  // ⚠️ Le etichette sono quelle dell'avviso rimasto dopo la riconciliazione del
  // 17/8 — quello dentro la card della singola immagine. Quello che la prova
  // afferma non è cambiato: la pagina DICE che l'immagine non è stata messa
  // via, e OFFRE di ripetere il salvataggio.
  const client = leggi("src/app/(marketing)/genera-immagini/genera-client.tsx");
  assert.match(client, /genera-tenuta-avviso/);
  assert.match(client, /genera-tenuta-riprova/);
  assert.match(client, /Riprova il salvataggio/);
  assert.match(client, /non è finita fra le tue immagini/);
  // e l'avviso è annunciato anche a chi non guarda lo schermo
  assert.match(client, /role="alert"/);
});
