import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { puoEntrareNelPannello } from "../src/lib/server/admin-auth";

const leggi = (rel: string) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("157: la tavola di verità del pannello — chi entra e chi no", () => {
  // il superuser entra, sempre, con o senza chiave, con o senza altri superuser
  assert.equal(puoEntrareNelPannello("superuser", false, true), true);
  assert.equal(puoEntrareNelPannello("superuser", true, true), true);
  // il ruolo admin NON entra più: senza chiave niente, con la chiave niente
  // lo stesso, perché la chiave non è una via d'ingresso da un superuser in poi
  assert.equal(puoEntrareNelPannello("admin", false, true), false);
  assert.equal(puoEntrareNelPannello("admin", true, true), false);
  // un utente qualunque non entra
  assert.equal(puoEntrareNelPannello("user", false, false), false);
  assert.equal(puoEntrareNelPannello(null, false, false), false);
  // la chiave d'avvio apre SOLO finché il trono è vuoto (primo avvio)
  assert.equal(puoEntrareNelPannello(null, true, false), true);
  assert.equal(puoEntrareNelPannello("admin", true, false), true);
  // database illeggibile: la chiave non apre «perché non so»
  assert.equal(puoEntrareNelPannello(null, true, null), false);
  assert.equal(puoEntrareNelPannello("admin", true, null), false);
});

test("157: le guardie del pannello decidono attraverso la funzione pura", () => {
  const sorgente = leggi("src/lib/server/admin-auth.ts");
  // la chiave non basta più da sola: passa dalla tavola di verità
  assert.match(sorgente, /puoEntrareNelPannello\(null, hasAdminSetupKey\(c\), await esisteSuperuser\(\)\)/);
  // leggere il pannello è del superuser: l'admin non compare più nella guardia
  assert.match(sorgente, /return \(await getAdminRole\(c\)\) === "superuser";/);
  assert.doesNotMatch(sorgente, /role === "admin" \|\| role === "superuser"/);
});

test("157: il menu utente mostra il pannello solo al superuser", () => {
  const sorgente = leggi("src/features/auth/components/user-button.tsx");
  assert.match(sorgente, /const isAdmin = me\?\.role === "superuser";/);
  assert.doesNotMatch(sorgente, /const isAdmin = me\?\.role === "admin" \|\|/);
});

test("157: la pagina /admin dà all'admin un messaggio, non il modulo della chiave", () => {
  // la pagina e i suoi componenti estratti (il tetto di righe li ha spostati
  // in file loro): la garanzia è dell'insieme, e l'insieme si legge insieme
  const sorgente =
    leggi("src/app/admin/page.tsx") +
    leggi("src/app/admin/admin-solo-superuser.tsx") +
    leggi("src/app/admin/admin-modulo-chiave.tsx");
  assert.match(sorgente, /if \(me\?\.role === "admin"\) \{ setSoloAdmin\(true\);/);
  assert.match(sorgente, /data-testid="admin-solo-superuser"/);
  assert.match(sorgente, /Solo il superuser apre il pannello di controllo/);
  // e l'ingresso con la sessione resta solo superuser
  assert.match(sorgente, /if \(me\?\.role === "superuser"\) \{/);
});

test("157: la prova costosa dello storage è del solo superuser", () => {
  const sorgente = leggi("src/app/api/storage-status/route.ts");
  assert.match(sorgente, /return ruolo === "superuser";/);
  assert.doesNotMatch(sorgente, /ruolo === "admin" \|\| ruolo === "superuser"/);
});

test("157: il bootstrap a trono vuoto resta la sola via della chiave", () => {
  const sorgente = leggi("src/app/api/[[...route]]/admin.ts");
  // claim-superuser continua a chiudersi da sé quando il trono è occupato
  assert.match(sorgente, /already-set/);
  // e le rotte di lettura passano tutte dalla stessa guardia
  assert.match(sorgente, /allowAdminRead as allow/);
});
