// ─────────────────────────────────────────────────────────────────────────────
// LO SFONDO DELL'HERO SI GENERA, I TESTI RESTANO (voce 12 — 232).
import assert from "node:assert/strict";
import { it } from "node:test";

import { BUILTIN_TEMPLATES } from "@/features/editor/data/builtin-templates";
import {
  SUFFISSO_SOLO_SFONDO,
  promptSfondo,
  trovaSfondo,
  type OggettoHero,
} from "@/features/hero/sfondo-hero";

const HERO = BUILTIN_TEMPLATES.filter((t) =>
  ["builtin-hero-lancio", "builtin-hero-conferenza", "builtin-hero-studio"].includes(t.id),
);

it("il prompt porta il divieto di scritte e non duplica il punto", () => {
  const p = promptSfondo("apertura conferenza di fotografia");
  assert.ok(p.startsWith("apertura conferenza di fotografia. "));
  assert.ok(p.endsWith(SUFFISSO_SOLO_SFONDO));
  assert.ok(p.includes("No text"));
  // il punto finale del tema non si duplica
  const conPunto = promptSfondo("Notte di capodanno.");
  assert.ok(conPunto.startsWith("Notte di capodanno. Background"));
  assert.ok(!conPunto.includes(".."));
});

it("nei tre modelli della voce 15 il fondo è l'oggetto 1", () => {
  assert.equal(HERO.length, 3, "i modelli hero sono tre");
  for (const t of HERO) {
    const doc = JSON.parse(t.json) as { objects: OggettoHero[] };
    const indice = trovaSfondo(doc.objects, { width: t.width, height: t.height });
    assert.equal(indice, 1, `${t.id}: il fondo non è l'oggetto 1`);
  }
});

it("senza un rettangolo pieno come il foglio non c'è fondo", () => {
  assert.equal(trovaSfondo([{ type: "rect", width: 100, height: 100 }], { width: 1920, height: 1080 }), null);
  assert.equal(
    trovaSfondo([{ type: "textbox", width: 1920, height: 1080 }], { width: 1920, height: 1080 }),
    null,
    "un testo grande non è un fondo",
  );
  assert.equal(trovaSfondo([], { width: 1920, height: 1080 }), null);
});

it("la sostituzione simulata non tocca i testi (5 / 8 / 4)", () => {
  const attesi = [5, 8, 4];
  HERO.forEach((t, i) => {
    const doc = JSON.parse(t.json) as {
      objects: (OggettoHero & { type?: string; text?: string })[];
    };
    const indice = trovaSfondo(doc.objects, { width: t.width, height: t.height });
    assert.ok(indice !== null);
    // la cura: il fondo esce, l'immagine entra — i testi non li tocca nessuno
    const dopo = doc.objects.filter((_, j) => j !== indice);
    dopo.splice(indice, 0, { type: "image" });
    const testi = dopo.filter((o) => o.type === "textbox").length;
    assert.equal(testi, attesi[i], `${t.id}: i textbox sono cambiati`);
  });
});
