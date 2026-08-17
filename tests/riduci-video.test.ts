import assert from "node:assert/strict";
import test from "node:test";

// Le parti PURE del riduttore (18/8): i parametri ffmpeg e la soglia. La
// ricompressione vera vive nel browser (wasm) e la prova la fa
// smoke-video-editor-159.mjs, che misura i BYTE spediti.
import {
  MAX_VIDEO_MB,
  sogliaVideoMb,
} from "../src/lib/upload-limits";
import { argomentiRiduzione, preparaVideo } from "../src/features/storage/carica";

test("riduttore: i parametri ricomprimono senza ingrandire mai", () => {
  const args = argomentiRiduzione("in.mp4");
  // la virgola dentro min() protegge il filtro: senza escape ffmpeg leggerebbe
  // due filtri, «min(1280» e «iw):-2», e morirebbe con un errore di sintassi
  assert.ok(args.includes("scale=min(1280\\,iw):-2"), JSON.stringify(args));
  // il motore e' quello che l'export usa gia': x264 veloce, non uno nuovo
  const i = args.indexOf("-c:v");
  assert.equal(args[i + 1], "libx264");
  assert.ok(args.includes("ultrafast"));
  // l'output resta un mp4 che il foglio sa caricare
  assert.equal(args.at(-1), "out.mp4");
});

test("riduttore: la soglia e' 64 MB fuori dalle prove in browser", () => {
  assert.equal(MAX_VIDEO_MB, 64);
  assert.equal(sogliaVideoMb(), 64);
});

test("riduttore: un video GIUSTO non viene toccato", async () => {
  const piccolo = new File([new Uint8Array(1024)], "clip.webm", { type: "video/webm" });
  const esito = await preparaVideo(piccolo);
  assert.equal("errore" in esito, false);
  if (!("errore" in esito)) {
    assert.equal(esito.ridotto, false);
    assert.equal(esito.file, piccolo, "il file attraversa la rete COSI' COM'E'");
  }
});

test("riduttore: un video ENORME che il motore non puo' ridurre dice i numeri veri", async () => {
  // Nel nodo non c'e' il wasm: la riduzione non parte, e l'esito deve essere
  // l'errore onesto — mai caricare un file che il server rifiuterebbe.
  const enorme = new File([new Uint8Array(65 * 1024 * 1024)], "enorme.mp4", {
    type: "video/mp4",
  });
  const esito = await preparaVideo(enorme);
  assert.ok("errore" in esito, "senza motore, l'enorme non passa");
  if ("errore" in esito) {
    assert.equal(esito.errore, "troppo-grande");
    assert.equal(esito.mb, 65);
    assert.equal(esito.max, 64);
  }
});
