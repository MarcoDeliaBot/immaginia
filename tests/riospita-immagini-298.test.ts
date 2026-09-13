import assert from "node:assert/strict";
import test from "node:test";

import {
  riospitaImmagini,
  type DipendenzeRiospitazione,
} from "../src/lib/server/riospita-immagini";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 296 T3 (lettera 298): il rehost delle immagini importate, in unità
// pure con le dipendenze iniettabili (idioma 255: scarica/metti finte, zero
// rete). Il patto: https si riospita, http resta segnaposto, il fallimento si
// dichiara nei conti invece di tacere o di rompere l'import.
// ─────────────────────────────────────────────────────────────────────────────

const foglio = (oggetti: object[]): string =>
  JSON.stringify({ version: "5.3.0", background: "#ffffff", objects: oggetti });

const immagine = (src: string): Record<string, unknown> => ({ type: "image", src, width: 300 });

/** Banco: scariche e scritture finte, con i guasti impostabili. */
const banco = (opzioni: { guasti?: Record<string, boolean>; nonConfigurato?: boolean } = {}) => {
  const scaricate: string[] = [];
  const messe: Array<{ chiave: string; byte: number }> = [];
  const dip: DipendenzeRiospitazione = {
    scarica: async (url) => {
      if (opzioni.guasti?.[url]) return { ok: false };
      scaricate.push(url);
      return { ok: true, dati: new Uint8Array([1, 2, 3]), tipo: "image/png" };
    },
    metti: async (chiave, dati, _tipo: string) => {
      if (opzioni.nonConfigurato) throw new Error("storage-non-configurato");
      messe.push({ chiave, byte: dati.length });
      return { url: `https://cdn.immaginia.test/${chiave}` };
    },
  };
  return { dip, scaricate, messe };
};

const CONTESTO = { userId: "proprietario-298", quotaUtente: 500_000_000 };

test("rehost: gli src https cambiano casa, anche dentro i gruppi", async () => {
  const { dip, scaricate, messe } = banco();
  const json = foglio([
    immagine("https://esterno.example/foto.png"),
    {
      type: "group",
      objects: [immagine("https://esterno.example/dentro.jpg")],
    },
  ]);

  const esito = await riospitaImmagini(json, CONTESTO, dip);
  assert.equal(esito.riospite, 2, "due immagini riospite");
  assert.equal(esito.saltate, 0);
  assert.equal(esito.segnaposto, 0);
  assert.equal(scaricate.length, 2, "una scarica per url");
  assert.equal(messe.length, 2, "due scritture");

  const nuovi = JSON.parse(esito.json) as { objects: Array<{ src?: string; objects?: Array<{ src?: string }> }> };
  assert.match(nuovi.objects[0].src ?? "", /^https:\/\/cdn\.immaginia\.test\/template-import\/[0-9a-f]{32}\.png$/);
  const dentro = nuovi.objects[1] as { objects: Array<{ src?: string }> };
  assert.match(dentro.objects[0].src ?? "", /^https:\/\/cdn\.immaginia\.test\/template-import\/[0-9a-f]{32}\.jpg$/, "anche nei gruppi");
});

test("rehost: lo stesso url si scarica UNA volta e riceve la STESSA chiave", async () => {
  const { dip, scaricate, messe } = banco();
  const json = foglio([
    immagine("https://esterno.example/stessa.png"),
    immagine("https://esterno.example/stessa.png"),
  ]);
  const esito = await riospitaImmagini(json, CONTESTO, dip);
  assert.equal(esito.riospite, 2);
  assert.equal(scaricate.length, 1, "una sola scarica per lo stesso url");
  assert.equal(new Set(messe.map((m) => m.chiave)).size, 1, "chiave deterministica: stessa casa");
});

test("rehost: un src http resta segnaposto e non parte nessuna scarica", async () => {
  const { dip, scaricate, messe } = banco();
  const json = foglio([immagine("http://esterno.example/foto.png")]);
  const esito = await riospitaImmagini(json, CONTESTO, dip);
  assert.equal(esito.riospite, 0);
  assert.equal(esito.segnaposto, 1);
  assert.equal(scaricate.length, 0, "http non si scarica");
  assert.equal(messe.length, 0);
  const dentro = JSON.parse(esito.json) as { objects: Array<{ src: string }> };
  assert.equal(dentro.objects[0].src, "http://esterno.example/foto.png", "lo src resta com'era");
});

test("rehost: la scarica che fallisce lascia lo src originale e conta saltate", async () => {
  const { dip, messe } = banco({ guasti: { "https://esterno.example/rotta.png": true } });
  const json = foglio([immagine("https://esterno.example/rotta.png")]);
  const esito = await riospitaImmagini(json, CONTESTO, dip);
  assert.equal(esito.saltate, 1, "il fallimento si dichiara");
  assert.equal(esito.riospite, 0);
  assert.equal(messe.length, 0);
  const dentro = JSON.parse(esito.json) as { objects: Array<{ src: string }> };
  assert.equal(dentro.objects[0].src, "https://esterno.example/rotta.png", "lo src originale resta: il template funziona finché l'esterno vive");
});

test("rehost: storage non configurato → saltate, url originale, nessuna eccezione", async () => {
  const { dip } = banco({ nonConfigurato: true });
  const json = foglio([immagine("https://esterno.example/foto.png")]);
  const esito = await riospitaImmagini(json, CONTESTO, dip);
  assert.equal(esito.saltate, 1);
  assert.equal(esito.riospite, 0);
  const dentro = JSON.parse(esito.json) as { objects: Array<{ src: string }> };
  assert.equal(dentro.objects[0].src, "https://esterno.example/foto.png");
});

test("rehost: data:, blob: e i relativi non sono esterni e non si contano", async () => {
  const { dip, scaricate } = banco();
  const json = foglio([
    immagine("data:image/png;base64,AAAA"),
    immagine("blob:https://immaginia.com/aaaa"),
    immagine("/assets/locali.png"),
  ]);
  const esito = await riospitaImmagini(json, CONTESTO, dip);
  assert.equal(esito.riospite, 0);
  assert.equal(esito.segnaposto, 0);
  assert.equal(esito.saltate, 0);
  assert.equal(scaricate.length, 0);
});

test("CONTROLLO POSITIVO: il json in uscita resta un foglio valido e i conteggi tornano", async () => {
  const { dip, messe } = banco();
  const json = foglio([
    immagine("https://esterno.example/a.png"),
    immagine("http://esterno.example/b.png"),
    immagine("https://esterno.example/c.png"),
  ]);
  const esito = await riospitaImmagini(json, CONTESTO, dip);
  const dentro = JSON.parse(esito.json) as { objects: Array<{ src?: string }> };
  assert.equal(dentro.objects.length, 3);
  assert.equal(esito.riospite + esito.segnaposto + esito.saltate, 3, "ogni src esterno è conto in una voce sola");
  assert.match(dentro.objects[0].src ?? "", /^https:\/\/cdn\./, "a: riospitata");
  assert.match(dentro.objects[1].src ?? "", /^http:/, "b: segnaposto http resta");
  assert.match(dentro.objects[2].src ?? "", /^https:\/\/cdn\./, "c: riospitata");
  assert.ok(messe.every((m) => m.chiave.startsWith("template-import/")), "le chiavi vivono nella cartella del template importato");
});
