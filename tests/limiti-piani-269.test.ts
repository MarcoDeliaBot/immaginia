import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

import { baseDelListino, limitiEffettivi } from "../src/lib/server/limiti-piani";
import { statoQuotaGiorno, QUOTA_GIORNALIERA } from "../src/features/ai/quota";

const QUI = dirname(fileURLToPath(import.meta.url));
const RADICE = join(QUI, "..");
const leggi = (p: string) => readFileSync(join(RADICE, p), "utf8");

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 161, LETTERA 269: aiGiorno entra nel pannello dei limiti come override.
// La base deriva da QUOTA_GIORNALIERA (le stesse costanti del 17/8), l'override
// è per piano, e `null` = campo tolto (stesso idioma degli altri).
// ─────────────────────────────────────────────────────────────────────────────

test("baseDelListino: aiGiorno dalla stessa fonte di QUOTA_GIORNALIERA", () => {
  const base = baseDelListino();
  assert.equal(base.gratis.aiGiorno, QUOTA_GIORNALIERA.gratis);
  assert.equal(base.pro.aiGiorno, QUOTA_GIORNALIERA.pro);
  assert.equal(base.ultra.aiGiorno, QUOTA_GIORNALIERA.ultra);
});

test("statoQuotaGiorno con override: il numero vince sulla costante", () => {
  // override 10 su gratis (costante 5): a 4 usate restano 6
  const s = statoQuotaGiorno(4, "gratis", 10);
  assert.equal(s.restanti, 6);
  assert.equal(s.quota, 10);
  assert.equal(s.esaurita, false);
});

test("statoQuotaGiorno con override null: nessun tetto (Ultra)", () => {
  const s = statoQuotaGiorno(4, "ultra", null);
  assert.equal(s.esaurita, false);
  assert.equal(s.quota, null);
});

test("statoQuotaGiorno senza override: com'era (5 gratis)", () => {
  const s = statoQuotaGiorno(4, "gratis");
  assert.equal(s.restanti, 1);
  assert.equal(s.esaurita, false);
});

test("limitiEffettivi: un override aiGiorno su ultra cambia solo quello", () => {
  const effettivi = limitiEffettivi({ ultra: { aiGiorno: 100 } });
  assert.equal(effettivi.ultra.aiGiorno, 100);
  assert.equal(effettivi.gratis.aiGiorno, QUOTA_GIORNALIERA.gratis);
  // gli altri campi di ultra non cambiano
  assert.equal(effettivi.ultra.aiMese, 1200);
});

test("limitiEffettivi: senza override, aiGiorno resta la base", () => {
  const effettivi = limitiEffettivi({});
  assert.equal(effettivi.gratis.aiGiorno, QUOTA_GIORNALIERA.gratis);
  assert.equal(effettivi.pro.aiGiorno, QUOTA_GIORNALIERA.pro);
});

test("strutturale: i lettori del giorno passano dall'override dell'admin", () => {
  // Cura alla fusione (ZCode, 12/9): dal 259 il muro della quota sta in
  // `blocco-quota.ts` (ai.ts delega), quindi la sorveglianza segue il muro:
  // il suo LETTORE default legge `tettoAiGiornoDi` e il conto del giorno
  // riceve il tetto come terzo argomento — per tutte e nove le rotte.
  const muro = leggi("src/lib/server/blocco-quota.ts");
  const quotaAi = leggi("src/app/api/[[...route]]/quota-ai.ts");
  assert.match(muro, /const tettoGiorno = await tettoAiGiornoDi\(userId, piano\);/);
  assert.match(muro, /d\.contoGiorno\(usateOggi, piano, tettoGiorno\)/);
  assert.match(quotaAi, /tettoAiGiornoDi\(me, piano\)/);
  // La rotta del pannello accetta il campo, e la sezione lo mostra.
  const rotta = leggi("src/app/api/[[...route]]/admin-limiti-piani.ts");
  assert.match(rotta, /aiGiorno: z\.number\(\)/);
  const sezione = leggi("src/app/admin/admin-limiti-section.tsx");
  assert.match(sezione, /id: "aiGiorno"/);
  // Controllo positivo: la forma a DUE argomenti (quella vecchia) non c'è più
  // nel muro — né direttamente né come default dei deps.
  const sbagliate: string[] = [];
  let indice = muro.indexOf("contoGiorno(usateOggi, piano)");
  while (indice >= 0) {
    sbagliate.push(muro.slice(indice, indice + 40));
    indice = muro.indexOf("contoGiorno(usateOggi, piano)", indice + 1);
  }
  assert.deepEqual(sbagliate, [], "chiamate a due argomenti nel muro");
});
