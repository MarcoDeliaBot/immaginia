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
  assert.ok(dalRitiro.includes("revalidateTag(TAG_META_DESIGN)"), "manca l'invalidazione di design-meta");
  assert.ok(dalRitiro.includes("revalidateTag(TAG_OG_DESIGN)"), "manca l'invalidazione di design-og");
});

test("i nomi delle cache combaciano con quelli delle letture pubbliche", () => {
  // Il contratto è la COSTANTE, non letterali sparsi nei consumatori
  // (incarico 34): prima la prova cercava «design-meta» nella pagina, che
  // nel frattempo era diventata una costante — falso allarme — mentre
  // social.ts riscriveva il nome a mano: due stringhe storte e un progetto
  // ritirato restava in cache fino a scadenza. Ora il modulo che dichiara
  // i nomi inchioda i valori, e i tre consumatori citano le costanti.
  const cache = readFileSync("src/lib/server/anteprima-design-cache.ts", "utf8");
  assert.ok(
    cache.includes('export const TAG_META_DESIGN = "design-meta"'),
    "il valore di TAG_META_DESIGN è il contratto del nome cache della pagina /d/<id>",
  );
  assert.ok(
    cache.includes('export const TAG_OG_DESIGN = "design-og"'),
    "il valore di TAG_OG_DESIGN è il contratto del nome cache della miniatura social",
  );
  const pagina = readFileSync("src/app/d/[id]/page.tsx", "utf8");
  const og = readFileSync("src/app/d/[id]/og-image/route.ts", "utf8");
  assert.ok(pagina.includes("cachedPublicRead(TAG_META_DESIGN"), "la pagina non legge più dalla costante design-meta");
  assert.ok(og.includes("TAG_OG_DESIGN"), "l'og-image non legge più dalla costante design-og");
  const social = readFileSync(ROTTA, "utf8");
  assert.ok(social.includes("revalidateTag(TAG_META_DESIGN)"), "il ritiro riscrive design-meta a mano: i nomi possono di nuovo divergere");
  assert.ok(social.includes("revalidateTag(TAG_OG_DESIGN)"), "il ritiro riscrive design-og a mano: i nomi possono di nuovo divergere");
});

test("M1 — pubblicare ha il freno a raffica come le altre mutazioni", () => {
  const src = readFileSync(ROTTA, "utf8");
  // ⚠️ INCARICO 90: si guarda TUTTA la rotta publish, non il tratto prima
  // della moderazione. Il freno sta DOPO la moderazione (un account limitato
  // prende 403, non 429 — lo dichiara il commento in social.ts): il vecchio
  // taglio fino a statoModerazione codificava l'ordine sbagliato e avrebbe
  // fatto passare una rotta senza freno purché prima della moderazione.
  const inizio = src.indexOf('"/publish/:projectId"');
  const rotta = src.slice(inizio, src.indexOf(".delete(", inizio));
  assert.ok(
    rotta.includes('socialMutationLimit("publish", id)'),
    "la rotta di pubblicazione non ha il limite a raffica",
  );
  const integrità = readFileSync("src/lib/server/social-integrity.ts", "utf8");
  assert.ok(integrità.includes('"publish"'), "publish non è fra le mutazioni governate");
});
