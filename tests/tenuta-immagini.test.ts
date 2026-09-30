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

const dipendenze = (
  conserva: DipendenzeConsegna["conserva"],
): DipendenzeConsegna => ({
  misura: (bytes) => import("../src/lib/server/misura-immagine").then((m) => m.misuraImmagine(bytes)),
  conserva,
  conta: async () => {},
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
    { dati, contentType: "image/png", prompt: "x", chiesta: ORIZZONTALE },
    dipendenze(async () => ({ stato: "errore", motivo: "bucket irraggiungibile" })),
  );
  assert.equal(esito.stato, "consegnata");
  if (esito.stato !== "consegnata") return;
  // l'immagine è consegnata lo stesso: la promessa della voce
  assert.ok(esito.corpo.data.startsWith("data:image/png;base64,"));
  assert.equal("tenuta" in esito.corpo, false);
  assert.deepEqual(esito.corpo.tenutaErrore, {
    stato: "errore",
    motivo: "bucket irraggiungibile",
  });
});

test("131: lo spazio finito si dice per quello che è, non come errore generico", async () => {
  const dati = await immagineVera(1216, 688);
  const esito = await consegnaImmagine(
    { dati, contentType: "image/png", prompt: "x", chiesta: ORIZZONTALE },
    dipendenze(async () => ({ stato: "spazio" })),
  );
  if (esito.stato !== "consegnata") throw new Error("attesa una consegna");
  assert.deepEqual(esito.corpo.tenutaErrore, { stato: "spazio", motivo: undefined });
});

test("131: quando invece va, la risposta resta quella di sempre", async () => {
  const dati = await immagineVera(1216, 688);
  const esito = await consegnaImmagine(
    { dati, contentType: "image/png", prompt: "x", chiesta: ORIZZONTALE },
    dipendenze(async () => "/api/files/k.png"),
  );
  if (esito.stato !== "consegnata") throw new Error("attesa una consegna");
  assert.equal(esito.corpo.tenuta, "/api/files/k.png");
  assert.equal("tenutaErrore" in esito.corpo, false);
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
  const client = leggi("src/app/(marketing)/genera-immagini/genera-client.tsx");
  assert.match(client, /genera-tenuta-errore/);
  assert.match(client, /genera-tenuta-riprova/);
  assert.match(client, /Riprova a conservarla/);
  assert.match(client, /non sono riuscito a conservarla/);
});

test("131 residuo: la riprova chiama la rotta GIUSTA e dice l'esito dei suoi fallimenti", () => {
  const client = leggi("src/app/(marketing)/genera-immagini/genera-client.tsx");
  // il difetto vero, trovato dalla controprove in browser: la riprova
  // puntava a /api/generate-image/conserva, che non esiste — la rotta sta
  // sotto /api/ai, come la generazione. Con l'URL sbagliato la riprova
  // partiva MAI: 404 nel silenzio.
  // (453) Il MEZZO è cambiato: la rotta giusta ora si legge nella stringa
  // che il condotto (`postaAi`) spedisce; l'intenzione della prova è intatta.
  assert.match(client, /postaAi[^()]*\(\s*\"\/api\/ai\/generate-image\/conserva\"/);
  assert.doesNotMatch(client, /postaAi[^()]*\(\s*\"\/api\/generate-image\/conserva\"/);
  // l'esito dell'ultima riprova, detto a parole: il silenzio faceva
  // sembrare il clic inutile
  assert.match(client, /genera-tenuta-riprova-esito/);
  assert.match(client, /Ci ho riprovato e non è andata/);
});
