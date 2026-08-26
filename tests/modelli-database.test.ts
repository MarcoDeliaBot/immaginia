// ─────────────────────────────────────────────────────────────────────────────
// I CINQUE MODELLI NATI NEL DATABASE (voce 233), ORA NEL CATALOGO DEL REPO.
//
// Esistevano SOLO nella tabella `project` di produzione — le cinque «rimaste»
// della riparazione della 191 — con la miniatura SVG del vecchio seed: la
// rotta immagine rispondeva 422 e su /modelli si vedeva il buco. Marco ha
// deciso il 26/8 di portarli dentro, non solo di fotografarli: il json è
// l'export vero della tabella, e queste prove fissano le promesse della voce.
//
// ⚠️ Gli id sono gli UUID di produzione, NON `builtin-*`, e devono restarlo:
// con lo stesso id la semina trova la riga «già presente» invece di creare un
// doppione, e gli indirizzi pubblici /modelli/<categoria>/<slug> non si
// muovono. Se qualcuno li «normalizzasse» in builtin-*, in produzione
// nascerebbero cinque doppioni: questa prova lo impedisce.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import test from "node:test";

import { BUILTIN_TEMPLATES } from "@/features/editor/data/builtin-templates";
import { categorySlugOf, slugify } from "@/features/templates/catalog";

const CINQUE: Array<{
  id: string;
  name: string;
  width: number;
  height: number;
  categoria: string;
  slug: string;
}> = [
  {
    id: "d1c0317e-8d03-419b-9970-b2f11b8adae5",
    name: "Storia · Saldi -40%",
    width: 1080,
    height: 1920,
    categoria: "storie-e-reel",
    slug: "storia-saldi-40",
  },
  {
    id: "efc84cc3-3063-411c-b9eb-8e1151f8c5dd",
    name: "Volantino · Grande apertura",
    width: 1240,
    height: 1748,
    categoria: "poster-e-volantini",
    slug: "volantino-grande-apertura",
  },
  {
    id: "18cf1245-12c5-45f1-ba60-898f6691530d",
    name: "Slide · Pitch 16:9",
    width: 1920,
    height: 1080,
    categoria: "presentazioni-e-banner",
    slug: "slide-pitch-16-9",
  },
  {
    id: "9bb1bc82-cd7d-46c8-a5a2-6dae607fa5b1",
    name: "Copertina · Podcast",
    width: 1080,
    height: 1080,
    categoria: "post-instagram",
    slug: "copertina-podcast",
  },
  {
    id: "505b555e-7481-4618-ad53-1586371aca75",
    name: "Menù del giorno · A4",
    width: 1240,
    height: 1754,
    categoria: "poster-e-volantini",
    slug: "menu-del-giorno-a4",
  },
];

type Oggetto = { type: string; name?: string };

const trova = (id: string) => {
  const t = BUILTIN_TEMPLATES.find((x) => x.id === id);
  assert.ok(t, `manca ${id}`);
  return t!;
};

test("⚠️ i cinque ci sono, con gli id UUID di produzione e i dati della riga vera", () => {
  for (const atteso of CINQUE) {
    const t = trova(atteso.id);
    assert.equal(t.name, atteso.name);
    assert.equal(t.width, atteso.width);
    assert.equal(t.height, atteso.height);
    assert.equal(t.isPro, false, "sono gratuiti: il catalogo pubblico li deve poter mostrare");
    assert.match(t.thumbnailUrl, /\.jpg$/, "miniatura JPEG resa nell'editor, mai SVG");
  }
});

test("le categorie derivate dalle misure combaciano con le pagine pubbliche vive", () => {
  // misurate sulle pagine vere il 26/8: storie-e-reel, poster-e-volantini ×2,
  // presentazioni-e-banner, post-instagram — e gli slug degli indirizzi
  // /modelli/<categoria>/<slug> non si muovono
  for (const atteso of CINQUE) {
    const t = trova(atteso.id);
    assert.equal(categorySlugOf(t.width, t.height), atteso.categoria, t.name);
    assert.equal(slugify(t.name), atteso.slug, t.name);
  }
});

test("ogni tela dichiara la pagina («clip») e resta a livelli veri, non un'immagine piatta", () => {
  for (const atteso of CINQUE) {
    const objs = (JSON.parse(trova(atteso.id).json) as { objects: Oggetto[] }).objects;
    assert.ok(objs.find((o) => o.name === "clip"), `${atteso.name}: manca l'oggetto pagina`);
    const vivi = objs.filter((o) => o.name !== "clip");
    const testi = vivi.filter((o) => o.type === "textbox");
    assert.ok(vivi.length >= 5, `${atteso.name}: ${vivi.length} oggetti, troppo pochi`);
    assert.ok(testi.length >= 3, `${atteso.name}: ${testi.length} testi, manca la gerarchia`);
    assert.equal(
      vivi.filter((o) => o.type === "image").length,
      0,
      `${atteso.name}: nessuna immagine esterna — la tela è tutta testo e forme`,
    );
  }
});
