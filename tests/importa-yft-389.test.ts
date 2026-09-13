import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

import { traduciYft } from "../src/lib/server/importa-yft";

// ─────────────────────────────────────────────────────────────────────────────
// 389 — IL TRADUTTORE YFT → FABRIC, puro (idioma importa-elementor).
//
// Il .yft è una serializzazione Fabric con i NOMI di yft-design: ciò che
// mappa pulito passa, ciò che non mappa diventa avviso e segnaposto o si
// salta — mai un crash per un file ospite. Le misure le dice il FILE quando
// le ha; la larghezza del corpo è il ripiego.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = JSON.parse(
  readFileSync(path.join(QUI, "fixtures", "yft", "cartello-base.yft.json"), "utf8"),
);

describe("389: la fixture .yft si traduce", () => {
  const r = traduciYft(FIXTURE, { larghezza: 1080 });
  const foglio = JSON.parse(r.json) as {
    background?: string;
    objects: Array<{ type: string; text?: string; src?: string; objects?: unknown[] }>;
  };

  test("le misure vincono dal FILE, non dal corpo (800×600, non 1080)", () => {
    assert.equal(r.width, 800);
    assert.equal(r.height, 600);
  });

  test("i tipi di yft-design diventano i nostri", () => {
    const tipi = foglio.objects.map((o) => o.type);
    assert.ok(tipi.filter((t) => t === "textbox").length >= 2, "i-text e textbox → textbox");
    assert.ok(tipi.includes("rect"));
    assert.ok(tipi.includes("image"), "l'immagine https passa");
    assert.ok(!tipi.includes("qrcode"), "il qrcode non si immagina: si salta");
  });

  test("il testo del cartello arriva come testo", () => {
    const titoli = foglio.objects.filter((o) => o.text === "Chiuso per ferie");
    assert.equal(titoli.length, 1);
  });

  test("l'immagine https conserva il suo src", () => {
    const immagine = foglio.objects.find((o) => o.type === "image");
    assert.equal(immagine?.src, "https://esempio.invalid/mare.png");
  });

  test("il qrcode saltato lo si dice, non lo si tace", () => {
    assert.ok(r.avvisi.some((a) => a.includes("qrcode")), "l'avviso c'è");
  });

  test("il fondo del file resta il fondo del foglio", () => {
    assert.equal(foglio.background, "#fef3c7");
  });
});

describe("389: ciò che non mappa non si immagina", () => {
  test("arctext e verticaltext si approssimano a textbox CON avviso", () => {
    const r = traduciYft(
      { objects: [
        { type: "arctext", text: "Arco", left: 0, top: 0, width: 200, height: 40 },
        { type: "verticaltext", text: "Verticale", left: 0, top: 100, width: 60, height: 200 },
      ] },
      { larghezza: 1080 },
    );
    const tipi = (JSON.parse(r.json) as { objects: Array<{ type: string }> }).objects;
    assert.deepEqual(tipi.map((o) => o.type), ["textbox", "textbox"]);
    assert.equal(r.avvisi.length, 2);
  });

  test("immagine http e immagine muta → segnaposto, mai uno src insicuro", () => {
    const r = traduciYft(
      { objects: [
        { type: "image", src: "http://insicuro/x.png", left: 0, top: 0, width: 100, height: 100 },
        { type: "svgimage", left: 0, top: 200, width: 100, height: 100 },
      ] },
      { larghezza: 1080 },
    );
    const oggetti = JSON.parse(r.json) as { objects: Array<{ type: string; src?: string; name?: string }> };
    assert.ok(oggetti.objects.every((o) => o.src === undefined), "nessuno src non https nel tradotto");
    assert.equal(oggetti.objects.filter((o) => o.type === "rect" && o.name === "segnaposto-immagine").length, 2);
    assert.equal(r.avvisi.length, 2);
  });

  test("linea senza coordinate e percorso senza path: saltati con avviso", () => {
    const r = traduciYft(
      { objects: [
        { type: "line", stroke: "#000" },
        { type: "path", left: 0, top: 0 },
        { type: "path", left: 0, top: 0, path: [["M", 0, 0], ["L", 10, 10]] },
      ] },
      { larghezza: 1080 },
    );
    const oggetti = JSON.parse(r.json) as { objects: Array<{ type: string }> };
    assert.deepEqual(oggetti.objects.map((o) => o.type), ["path"], "solo il path con il suo path passa");
    assert.equal(r.avvisi.length, 2);
  });

  test("il gruppo si traduce in gruppo, coi figli dentro (la convenzione Fabric resta)", () => {
    const r = traduciYft(
      { objects: [
        { type: "group", left: 0, top: 400, width: 200, height: 100,
          objects: [{ type: "i-text", text: "dentro", left: 10, top: 10, width: 100, height: 30 }] },
      ] },
      { larghezza: 1080 },
    );
    const gruppo = (JSON.parse(r.json) as { objects: Array<{ objects?: unknown[] }> }).objects[0]!;
    assert.ok(Array.isArray(gruppo.objects) && gruppo.objects.length === 1, "il figlio resta nel gruppo");
  });
});

describe("389: le misure e i rifiuti", () => {
  test("senza misure nel file vince il ripiego del corpo, dentro i limiti", () => {
    const r = traduciYft({ objects: [{ type: "rect", left: 0, top: 0, width: 10, height: 10 }] }, { larghezza: 1080 });
    assert.equal(r.width, 1080);
    assert.equal(r.height, 1620, "l'altezza di ripiego è proporzionale");
  });

  test("le misure folli del file si bordano ai limiti della rotta", () => {
    const r = traduciYft({ width: 20_000, height: 1, objects: [] }, { larghezza: 1080 });
    assert.equal(r.width, 8000);
    assert.equal(r.height, 50);
  });

  test("un file senza «objects» non passa: il motivo lo dice", () => {
    assert.throws(
      () => traduciYft({ content: [] }, { larghezza: 1080 }),
      /non ha una lista di oggetti/,
    );
    assert.throws(() => traduciYft(null, { larghezza: 1080 }));
  });
});
