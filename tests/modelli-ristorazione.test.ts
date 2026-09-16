// ─────────────────────────────────────────────────────────────────────────────
// I TRE MODELLI RISTORAZIONE (voce 227), PROVATI NELLE PROMESSE DELLA VOCE.
//
// Nascono da due foto di Marco. La promessa e' «una foto sola, tutto il resto
// e' testo che cambi tu»: qui si verifica che sia vera — livelli veri, una
// immagine sola, gerarchia di testi — e non un'immagine piatta col vestito buono.
//
// ── LA PROVA CHE MANCAVA A TUTTO IL CATALOGO ────────────────────────────────
// L'ultimo controllo vale per OGNI built-in, non solo per questi tre: ogni
// percorso della nostra origine citato da un modello (la miniatura, e la foto
// dentro il fabric JSON) deve esistere davvero sotto `public/`. E' la classe di
// difetto piu' silenziosa che ci sia: il modello e' registrato, la pagina lo
// mostra, e al posto della grafica c'e' il rettangolo rotto del browser — una
// bugia che si vede solo aprendo il sito con gli occhi. Nessuna prova la
// copriva: la miniatura veniva controllata solo per i tre hero, e la foto
// dentro il JSON da nessuno.
// ─────────────────────────────────────────────────────────────────────────────
import { existsSync } from "node:fs";
import { join } from "node:path";

import assert from "node:assert/strict";
import test from "node:test";

import { BUILTIN_TEMPLATES } from "@/features/editor/data/builtin-templates";

const RISTORAZIONE = [
  "builtin-margherita-spiegata",
  "builtin-offerta-martedi",
  "builtin-spaghetti-pomodoro",
];

type Oggetto = { type: string; name?: string; src?: string; clipPath?: { type?: string } };

const oggettiDi = (id: string): Oggetto[] => {
  const t = BUILTIN_TEMPLATES.find((x) => x.id === id);
  assert.ok(t, `manca ${id}`);
  return (JSON.parse(t!.json) as { objects: Oggetto[] }).objects;
};

test("i tre modelli ristorazione ci sono, misura post 1080x1350", () => {
  for (const id of RISTORAZIONE) {
    const t = BUILTIN_TEMPLATES.find((x) => x.id === id);
    assert.ok(t, `manca ${id}`);
    assert.match(t!.name, /— post$/);
    assert.equal(t!.width, 1080);
    assert.equal(t!.height, 1350);
    assert.equal(t!.isPro, false, "sono gratuiti: il catalogo pubblico li deve poter mostrare");
  }
});

test("una foto sola, tutto il resto e' testo modificabile", () => {
  for (const id of RISTORAZIONE) {
    const objs = oggettiDi(id);
    const vivi = objs.filter((o) => o.name !== "clip");
    const testi = vivi.filter((o) => o.type === "textbox");
    const foto = vivi.filter((o) => o.type === "image");
    assert.equal(foto.length, 1, `${id}: la promessa e' UNA foto sola, ce ne sono ${foto.length}`);
    assert.ok(vivi.length >= 8, `${id}: ${vivi.length} oggetti, troppi pochi per dire «a livelli»`);
    assert.ok(testi.length >= 4, `${id}: ${testi.length} testi, manca la gerarchia tipografica`);
  }
});

test("la pagina e' dichiarata: senza l'oggetto «clip» il ritaglio non sa dove finisce il foglio", () => {
  for (const id of RISTORAZIONE) {
    const clip = oggettiDi(id).find((o) => o.name === "clip");
    assert.ok(clip, `${id}: manca l'oggetto pagina`);
  }
});

test("la margherita e' ritagliata a cerchio davvero, non solo nell'intenzione", () => {
  const foto = oggettiDi("builtin-margherita-spiegata").find((o) => o.type === "image");
  assert.ok(foto, "manca la foto");
  assert.equal(
    foto!.clipPath?.type,
    "circle",
    "il cerchio dev'essere un clipPath vero: senza, esce quadrato",
  );
});

test("ogni file citato da un built-in esiste sotto public/ — miniature e foto", () => {
  const mancanti: string[] = [];
  for (const t of BUILTIN_TEMPLATES) {
    const citati = [t.thumbnailUrl];
    for (const o of (JSON.parse(t.json) as { objects: Oggetto[] }).objects) {
      if (typeof o.src === "string" && o.src.startsWith("/")) citati.push(o.src);
    }
    for (const url of citati) {
      if (url.startsWith("data:")) continue; // i data-URI sono autocontenuti
      if (!existsSync(join(process.cwd(), "public", url.replace(/^\//, "")))) {
        mancanti.push(`${t.id} -> ${url}`);
      }
    }
  }
  assert.deepEqual(
    mancanti,
    [],
    `file citati e assenti da public/: al loro posto il visitatore vede il rettangolo rotto\n${mancanti.join("\n")}`,
  );
});
