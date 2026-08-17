// ─────────────────────────────────────────────────────────────────────────────
// VOCE 157 — «entrambi» (correzione di Marco del 17/8)
//
// Il 16/8 la voce diceva «solo il super user»; il 17/8 Marco si e' corretto —
// «157 entrambi» — quindi admin E superuser entrano nel pannello, come prima.
// ⚠️ Due cose NON tornano indietro, e sono provate qui sotto:
//   1. `claim-superuser` non e' piu' raggiungibile da un admin: chi era admin
//      poteva promuoversi superuser DA SOLO, ed era una scala verso l'alto;
//   2. i ruoli si decidono in un solo posto (`lib/server/admin-auth.ts`), e
//      nessuno ne tiene una copia a casa propria.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  esisteSuperuserDa,
  puoCambiareIRuoli,
  puoEntrareNelPannello,
  ruoloApreIlPannello,
  ruoloCambiaIRuoli,
} from "../src/lib/server/admin-auth";

const leggi = (rel: string) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("157 entrambi: la tavola di verita' dell'INGRESSO nel pannello", () => {
  // il superuser entra, sempre, con o senza chiave
  assert.equal(puoEntrareNelPannello("superuser", false, true), true);
  assert.equal(puoEntrareNelPannello("superuser", true, true), true);
  // l'admin RIENTRA (17/8): senza chiave, e con un superuser gia' in carica
  assert.equal(puoEntrareNelPannello("admin", false, true), true);
  assert.equal(puoEntrareNelPannello("admin", true, true), true);
  // un utente qualunque e l'anonimo NON entrano: questo non e' cambiato
  assert.equal(puoEntrareNelPannello("user", false, true), false);
  assert.equal(puoEntrareNelPannello("user", true, true), false);
  assert.equal(puoEntrareNelPannello(null, false, true), false);
  assert.equal(puoEntrareNelPannello(null, false, false), false);
  // la chiave d'avvio apre SOLO finche' il trono e' vuoto (primo avvio)
  assert.equal(puoEntrareNelPannello(null, true, false), true);
  // database illeggibile: la chiave non apre «perche' non so»
  assert.equal(puoEntrareNelPannello(null, true, null), false);
  assert.equal(puoEntrareNelPannello("user", true, null), false);
});

test("157 entrambi: PROVA NEGATIVA — l'admin non si promuove da solo", () => {
  // ⚠️ Questa e' la porta che resta chiusa. Se qualcuno rimettesse il buco
  // (`ruoloCambiaIRuoli` che accetta "admin", o la guardia di
  // claim-superuser riportata a `allow`), queste righe diventano rosse.
  assert.equal(puoCambiareIRuoli("admin", false, true), false);
  assert.equal(puoCambiareIRuoli("admin", true, true), false);
  assert.equal(ruoloCambiaIRuoli("admin"), false);
  // e nemmeno un utente qualunque o un anonimo
  assert.equal(puoCambiareIRuoli("user", false, true), false);
  assert.equal(puoCambiareIRuoli(null, false, true), false);
  // il superuser si', e il BOOTSTRAP a trono vuoto pure: senza quello il
  // primo superuser non nascerebbe mai
  assert.equal(puoCambiareIRuoli("superuser", false, true), true);
  assert.equal(puoCambiareIRuoli(null, true, false), true);
  // ma la chiave non basta se un superuser esiste gia', ne' a database muto
  assert.equal(puoCambiareIRuoli(null, true, true), false);
  assert.equal(puoCambiareIRuoli(null, true, null), false);
});

test("157 entrambi: entrare e promuovere sono due domande DIVERSE", () => {
  // se le due tavole tornassero a coincidere, la scala sarebbe di nuovo
  // aperta senza che nessun'altra asserzione se ne accorga
  assert.notEqual(
    puoEntrareNelPannello("admin", false, true),
    puoCambiareIRuoli("admin", false, true),
  );
  assert.equal(ruoloApreIlPannello("admin"), true);
  assert.equal(ruoloApreIlPannello("superuser"), true);
  assert.equal(ruoloApreIlPannello("user"), false);
  assert.equal(ruoloApreIlPannello(null), false);
});

// ─────────────────────────────────────────────────────────────────────────────
// IL PRIMO AVVIO A DATABASE VERGINE
//
// ⚠️ Il difetto che queste prove chiudono era vero e ancora vivo. La colonna
// `role` NON sta nello schema drizzle (`src/db/schema.ts`, tabella "user"): la
// crea la migrate v3. Quindi al primissimo avvio il conteggio dei superuser
// non fallisce «un po'», fallisce di preciso — SQLSTATE **42703**, colonna
// inesistente. Trattarlo come «database muto» chiudeva la chiave d'avvio, e
// con essa la migrate che avrebbe creato la colonna: uno stallo perfetto,
// senza nessun modo di creare il primo capo.
//
// La distinzione e' fail-closed e non generosa: 42703 sulla colonna `role`
// vuol dire che quella colonna non esiste ANCORA, e prima della migrate v3
// nessuna riga puo' essere superuser — quindi «nessun superuser» e' un fatto,
// non un'ipotesi. Qualunque ALTRO errore (timeout, rete, tabella mancante,
// ignoto) resta `null`, e la chiave non apre.
//
// Il conteggio arriva INIETTATO, cosi' la regola si prova davvero — con gli
// errori veri — senza un Postgres e senza leggere il sorgente.
// ─────────────────────────────────────────────────────────────────────────────
const erroreSql = (code: string, message: string) =>
  Object.assign(new Error(message), { code });

test("bootstrap: 42703 sulla colonna role vuol dire trono VUOTO, non «non so»", async () => {
  const vergine = () =>
    Promise.reject(erroreSql("42703", 'column "role" does not exist'));
  assert.equal(await esisteSuperuserDa(vergine), false);
  // e il comportamento che conta: la chiave d'avvio APRE, quindi si arriva
  // alla migrate e il primo superuser puo' nascere
  assert.equal(puoCambiareIRuoli(null, true, await esisteSuperuserDa(vergine)), true);
  assert.equal(puoEntrareNelPannello(null, true, await esisteSuperuserDa(vergine)), true);
});

test("bootstrap: 42703 riconosciuto anche quando il driver lo annida in `cause`", async () => {
  const annidato = () =>
    Promise.reject(
      Object.assign(new Error("query failed"), {
        cause: erroreSql("42703", 'column "role" does not exist'),
      }),
    );
  assert.equal(await esisteSuperuserDa(annidato), false);
});

test("bootstrap: senza SQLSTATE vale il messaggio ESATTO, non un «contiene»", async () => {
  // il messaggio esatto di PostgreSQL, senza codice: si riconosce
  const soloMessaggio = () =>
    Promise.reject(new Error('column "role" does not exist'));
  assert.equal(await esisteSuperuserDa(soloMessaggio), false);
  // ⚠️ e i vicini NON devono passare: un «includes» generico li prenderebbe
  // tutti, e aprirebbe la chiave su guasti che non c'entrano niente
  const altraColonna = () =>
    Promise.reject(erroreSql("42703", 'column "ruolo" does not exist'));
  assert.equal(await esisteSuperuserDa(altraColonna), null);
  const tabellaAssente = () =>
    Promise.reject(erroreSql("42P01", 'relation "user" does not exist'));
  assert.equal(await esisteSuperuserDa(tabellaAssente), null);
  const quasi = () => Promise.reject(new Error("does not exist"));
  assert.equal(await esisteSuperuserDa(quasi), null);
});

test("bootstrap: ogni ALTRO guasto resta «non so», e la chiave NON apre", async () => {
  const timeout = () =>
    Promise.reject(erroreSql("57014", "canceling statement due to statement timeout"));
  assert.equal(await esisteSuperuserDa(timeout), null);
  assert.equal(puoCambiareIRuoli(null, true, await esisteSuperuserDa(timeout)), false);
  assert.equal(puoEntrareNelPannello(null, true, await esisteSuperuserDa(timeout)), false);

  const rete = () => Promise.reject(new Error("Error connecting to database"));
  assert.equal(await esisteSuperuserDa(rete), null);
  assert.equal(puoCambiareIRuoli(null, true, await esisteSuperuserDa(rete)), false);

  const ignoto = () => Promise.reject("qualcosa di non-Error");
  assert.equal(await esisteSuperuserDa(ignoto), null);
});

test("bootstrap: a database sano il conteggio decide, e la chiave si richiude", async () => {
  assert.equal(await esisteSuperuserDa(() => Promise.resolve(0)), false);
  assert.equal(await esisteSuperuserDa(() => Promise.resolve(1)), true);
  assert.equal(await esisteSuperuserDa(() => Promise.resolve(7)), true);
  // trono vuoto → la chiave apre; trono occupato → la chiave non serve piu'
  assert.equal(puoCambiareIRuoli(null, true, false), true);
  assert.equal(puoCambiareIRuoli(null, true, true), false);
  // ⚠️ e il trono vuoto NON promuove chi non ha la chiave
  assert.equal(puoCambiareIRuoli("admin", false, false), false);
  assert.equal(puoEntrareNelPannello("user", false, false), false);
});

test("157 entrambi: la guardia di claim-superuser e' quella della PROMOZIONE", () => {
  const sorgente = leggi("src/app/api/[[...route]]/admin.ts");
  const i = sorgente.indexOf('.get("/claim-superuser"');
  assert.ok(i > 0, "la rotta claim-superuser non esiste piu'");
  const rotta = sorgente.slice(i, i + 400);
  // `allowSuper` = allowAdminSuper = puoCambiareIRuoli: l'admin prende 401
  assert.match(rotta, /if \(!\(await allowSuper\(c\)\)\)/);
  assert.doesNotMatch(rotta, /if \(!\(await allow\(c\)\)\)/);
  // e la seconda serratura (409 quando il trono e' occupato) resta
  assert.match(sorgente, /already-set/);
  // le rotte di lettura, invece, passano dalla guardia che riapre all'admin
  assert.match(sorgente, /allowAdminRead as allow/);
});

test("157 entrambi: le due guardie passano dalle funzioni pure", () => {
  const sorgente = leggi("src/lib/server/admin-auth.ts");
  assert.match(sorgente, /allowAdminRead[\s\S]{0,200}puoEntrareNelPannello\(/);
  assert.match(sorgente, /allowAdminSuper[\s\S]{0,200}puoCambiareIRuoli\(/);
});

test("157 entrambi: il menu utente rimostra il pannello all'admin", () => {
  const sorgente = leggi("src/features/auth/components/user-button.tsx");
  assert.match(
    sorgente,
    /const isAdmin = me\?\.role === "admin" \|\| me\?\.role === "superuser";/,
  );
});

test("157 entrambi: la pagina /admin fa entrare l'admin con la sessione", () => {
  // la pagina e il modulo estratto dal tetto di righe: la garanzia e'
  // dell'insieme, e l'insieme si legge insieme
  const sorgente =
    leggi("src/app/admin/page.tsx") + leggi("src/app/admin/admin-modulo-chiave.tsx");
  assert.match(sorgente, /if \(me\?\.role === "admin" \|\| me\?\.role === "superuser"\) \{/);
  // la vista «solo il superuser» non ha piu' nessuno a cui parlare
  assert.doesNotMatch(sorgente, /admin-solo-superuser/);
  // ma cambiare i ruoli resta del superuser (o della chiave)
  assert.match(sorgente, /const canEditRoles = Boolean\(key\) \|\| myRole === "superuser";/);
});

test("157 entrambi: la prova costosa dello storage non tiene una copia della regola", () => {
  const sorgente = leggi("src/app/api/storage-status/route.ts");
  // FONTE UNICA: la decisione arriva da admin-auth, non da un confronto qui
  assert.match(sorgente, /ruoloApreIlPannello/);
  assert.doesNotMatch(sorgente, /ruolo === "superuser"/);
  assert.doesNotMatch(sorgente, /ruolo === "admin" \|\| ruolo === "superuser"/);
});
