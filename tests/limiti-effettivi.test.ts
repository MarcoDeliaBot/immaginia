import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { canzoniDelPiano, statoCanzoni } from "../src/features/musica/motore";

const leggi = (rel: string) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("133 t2: lo stato delle canzoni accetta i limiti EFFETTIVI, e cambiano il risultato", () => {
  const conOverride = statoCanzoni(2, "pro", { base: 3, bonus: 5 });
  assert.equal(conOverride.disponibili, 3, "la base è quella passata, non il listino");

  const baseSblocconata = statoCanzoni(3, "pro", { base: 3, bonus: 5 });
  assert.equal(baseSblocconata.disponibili, 8, "finita la base, il bonus passa");

  const senzaOverride = statoCanzoni(2, "pro");
  assert.equal(
    senzaOverride.disponibili,
    canzoniDelPiano("pro").base,
    "senza override vale il listino, identico",
  );

  const zero = statoCanzoni(0, "gratis", { base: 0, bonus: 0 });
  assert.equal(zero.fuoriPiano, true, "base zero resta «fuori piano», anche da pannello");
});

test("133 t2: il risolutore effettivo esiste e non lancia mai", () => {
  const sorgente = leggi("src/lib/server/limiti-piani.ts");
  assert.match(sorgente, /export const limitiEffettiviDi/);
  assert.match(sorgente, /leggiLimiti\(\)\.catch\(\(\) => null\)/);
  assert.match(sorgente, /baseDelListino\(\)\.gratis/, "piano sconosciuto ricade sul gratis, mai sul massimo");
});

test("133 t2: CHI CONSUMA I LIMITI LEGGE IL REGISTRO, non più il listino solo", () => {
  const superfici = [
    "src/app/api/[[...route]]/spazio.ts",
    "src/app/api/[[...route]]/musica.ts",
    "src/app/api/[[...route]]/brand.ts",
    "src/lib/server/immagini-generate.ts",
    "src/lib/server/offload-sweep.ts",
  ];
  for (const s of superfici) {
    assert.ok(
      leggi(s).includes("limitiEffettiviDi"),
      `${s} deve passare dal registro dei limiti`,
    );
  }
});

test("133 t2: il pannello visivo c'è, ed è montato nell'area sistema", () => {
  const pannello = leggi("src/app/admin/admin-limiti-section.tsx");
  assert.match(pannello, /testId="admin-limiti"/);
  assert.match(pannello, /data-testid="admin-limiti-salva"/);
  assert.match(pannello, /data-testid="admin-limiti-azzera"/);
  // il delta soltanto: ciò che cambia dal listino, non la riga intera
  assert.match(pannello, /bozza\[p\]\[id\] !== base\[p\]\[id\]/);
  assert.match(pannello, /"\/api\/admin\/limiti-piani"/);

  const pagina = leggi("src/app/admin/page.tsx");
  assert.match(pagina, /<AdminLimitiSection adminKey=\{key\} \/>/);
  assert.match(pagina, /mostra\("sistema"\) && <AdminLimitiSection/);
});
