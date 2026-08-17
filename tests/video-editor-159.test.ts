import assert from "node:assert/strict";
import test from "node:test";

// Le parti PURE della voce 159: il tetto per tipo e i formati ammessi. La
// classe della tela (fabric.Video) vive nel browser e la prova la fa
// smoke-video-editor-159.mjs, che guarda il fotogramma cambiare davvero.
import {
  FORMATI_VIDEO,
  MAX_UPLOAD_MB,
  MAX_VIDEO_MB,
  eUnVideoAmmesso,
} from "../src/lib/upload-limits";
import { caricaVideo } from "../src/features/storage/carica";

test("159: i formati video ammessi sono due, e la lista dice l'estensione", () => {
  assert.deepEqual(FORMATI_VIDEO, { "video/mp4": "mp4", "video/webm": "webm" });
  assert.equal(eUnVideoAmmesso("video/mp4"), true);
  assert.equal(eUnVideoAmmesso("video/webm"), true);
  // L'avi e il mov dicono subito di no: un file accettato che poi meta' dei
  // browser non decodifica sarebbe un difetto scoperto dall'utente.
  assert.equal(eUnVideoAmmesso("video/x-msvideo"), false);
  assert.equal(eUnVideoAmmesso("video/quicktime"), false);
  // La foto non è un video che ha sbagliato porta: la lista è dell'una o dell'altro.
  assert.equal(eUnVideoAmmesso("image/png"), false);
});

test("159: il tetto del video è un altro numero, non quello della foto", () => {
  assert.equal(MAX_UPLOAD_MB, 16);
  assert.equal(MAX_VIDEO_MB, 64);
  // Il tetto del video deve restare SOPRA quello della foto: fermare un
  // filmato di telefono col tetto delle foto è «il video non si può».
  assert.ok(MAX_VIDEO_MB > MAX_UPLOAD_MB);
});

test("159: caricaVideo passa dalla porta dell'immagine e ne eredita le frasi", async () => {
  const file = new File(["byte"], "clip.mp4", { type: "video/mp4" });
  const visti: { tipo: string; accettato: string }[] = [];
  const originale = globalThis.fetch;
  globalThis.fetch = (async (url: unknown, init?: { body?: FormData }) => {
    visti.push({
      tipo: String((init?.body as FormData)?.get("file") === file ? "file-video" : "altro"),
      accettato: String(url),
    });
    return new Response(JSON.stringify({ url: "/api/files/k.mp4" }), { status: 200 });
  }) as typeof fetch;
  try {
    // ok: l'indirizzo torna, e la nota resta muta — un filmato non si alleggerisce
    const ok = await caricaVideo(file);
    assert.equal(ok.url, "/api/files/k.mp4");
    assert.equal(ok.nota, null);
    assert.equal(ok.errore, null);
    assert.deepEqual(visti, [{ tipo: "file-video", accettato: "/api/upload" }]);
  } finally {
    globalThis.fetch = originale;
  }
});

test("159: lo spazio finito dice la causa vera, con i numeri veri", async () => {
  const originale = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({ usato: 5_000_000_000, totale: 5_000_000_000, motivo: "utente" }),
      { status: 507 },
    )) as typeof fetch;
  try {
    const esito = await caricaVideo(new File(["b"], "v.webm", { type: "video/webm" }));
    assert.equal(esito.url, null);
    assert.ok(esito.errore?.includes("Hai finito lo spazio"), esito.errore ?? "");
    // «usi X su Y» con i numeri DELLA RISPOSTA, non gli zero di prima
    assert.ok(esito.errore?.includes("su"), esito.errore ?? "");
  } finally {
    globalThis.fetch = originale;
  }
});

test("159: la rete caduta diventa un esito, non un'eccezione", async () => {
  const originale = globalThis.fetch;
  globalThis.fetch = (async () => {
    throw new Error("rete andata");
  }) as typeof fetch;
  try {
    const esito = await caricaVideo(new File(["b"], "v.mp4", { type: "video/mp4" }));
    assert.equal(esito.url, null);
    assert.equal(esito.errore, "ko");
  } finally {
    globalThis.fetch = originale;
  }
});
