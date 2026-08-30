import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// ═══════════════════════════════════════════════════════════════════════════
// VOCE 272, M3 — IL RITIRO SVUOTA LE CACHE D'ANTEPRIMA.
//
// Il contratto sta nel codice della rotta: il ramo DELETE di /publish deve
// invalidare ENTRAMBE le cache che servono l'anteprima di un design pubblico
// — «design-meta» (pagina /d/<id> e metadati dei link) e «design-og»
// (miniatura social). I nomi vengono da `cachedPublicRead` in `d/[id]/`:
// questa prova li tiene agganciati — il giorno in cui lì cambiano, qui è rosso.
// ═══════════════════════════════════════════════════════════════════════════

const ROTTA = "src/app/api/[[...route]]/social.ts";

test("il ritiro invalida le cache d'anteprima (design-meta e design-og)", () => {
  const src = readFileSync(ROTTA, "utf8");
  const dalRitiro = src.slice(src.indexOf('"/publish/:projectId"'), src.indexOf("design.unpublish"));
  assert.ok(dalRitiro.includes('revalidateTag("design-meta")'), "manca l'invalidazione di design-meta");
  assert.ok(dalRitiro.includes('revalidateTag("design-og")'), "manca l'invalidazione di design-og");
});

test("i nomi delle cache combaciano con quelli delle letture pubbliche", () => {
  const pagina = readFileSync("src/app/d/[id]/page.tsx", "utf8");
  const og = readFileSync("src/app/d/[id]/og-image/route.ts", "utf8");
  assert.ok(pagina.includes('"design-meta"'), "la pagina legge da design-meta: il nome è il contratto");
  assert.ok(og.includes('"design-og"'), "l'og-image legge da design-og: il nome è il contratto");
});

test("M1 — pubblicare ha il freno a raffica come le altre mutazioni", () => {
  const src = readFileSync(ROTTA, "utf8");
  const dalPublish = src.slice(src.indexOf('"/publish/:projectId"'), src.indexOf("statoModerazione(id)"));
  assert.ok(
    dalPublish.includes('socialMutationLimit("publish", id)'),
    "la rotta di pubblicazione non ha il limite a raffica",
  );
  const integrità = readFileSync("src/lib/server/social-integrity.ts", "utf8");
  assert.ok(integrità.includes('"publish"'), "publish non è fra le mutazioni governate");
});
