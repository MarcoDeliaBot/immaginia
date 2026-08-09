import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// «ELIMINA DEFINITIVAMENTE» DISTRUGGE DAVVERO (9/8)
//
// ⚠️ Il difetto: la rotta faceva `DELETE FROM project` e basta. Era l'unico
// pulsante di cancellazione definitiva che un utente puo' premere, e non
// liberava niente — gli oggetti restavano su R2 pagati per sempre, le righe di
// `user_file` continuavano a togliere quota a quella persona, e la corsa
// notturna non li avrebbe mai raggiunti perche' parte da `project` e quella
// riga era appena sparita.
//
// Adesso le due porte — il pulsante e la corsa notturna — passano dalla stessa
// funzione. Queste prove verificano che ci passino DAVVERO, perche' il modo in
// cui questo difetto e' nato e' che qualcuno ha scritto la seconda porta senza
// guardare la prima.
// ─────────────────────────────────────────────────────────────────────────────

const leggi = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const senzaCommenti = (s: string) =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const POTA = leggi("../src/lib/server/cestino-pota.ts");
const ROTTE = leggi("../src/app/api/[[...route]]/projects.ts");

/** Il corpo della rotta che cancella definitivamente. */
const rottaDelete = () => {
  const i = ROTTE.indexOf("// eliminazione DEFINITIVA (dal cestino)");
  assert.ok(i > 0, "la rotta che cancella definitivamente non esiste piu'");
  return ROTTE.slice(i, ROTTE.indexOf('.post(\n    "/:id/duplicate"', i));
};

// ── LE DUE PORTE PASSANO DALLA STESSA FUNZIONE ─────────────────────────────

test("esiste UNA sola funzione che distrugge un progetto", () => {
  assert.match(POTA, /export const distruggiProgetto = async \(/);
});

test("il pulsante «Elimina definitivamente» la usa", () => {
  const corpo = rottaDelete();
  assert.match(corpo, /distruggiProgetto\(id\)/,
    "la rotta cancella per conto suo invece di passare dalla porta");
});

test("la corsa notturna usa la STESSA funzione", () => {
  // Due copie prima o poi divergono, e il giorno in cui succede una delle due
  // porte lascia gli orfani.
  const i = POTA.indexOf("for (const id of daFare)");
  assert.ok(i > 0, "il ciclo della corsa notturna non esiste");
  assert.match(POTA.slice(i, i + 300), /await distruggiProgetto\(id\)/);
});

test("la rotta NON cancella piu' la riga per conto suo", () => {
  // ⚠️ E' la prova che vale piu' di tutte: se qualcuno rimettesse qui una
  // `db.delete(projects)`, il difetto tornerebbe identico e in silenzio.
  const corpo = senzaCommenti(rottaDelete());
  assert.doesNotMatch(corpo, /db\s*\n?\s*\.delete\(projects\)/,
    "la rotta e' tornata a cancellare solo la riga");
});

test("la proprieta' si controlla PRIMA di distruggere", () => {
  // Senza, chiunque conosca un id cancellerebbe il progetto di un altro.
  const corpo = rottaDelete();
  const controllo = corpo.indexOf("eq(projects.userId, auth.token.id)");
  const distruzione = corpo.indexOf("distruggiProgetto(id)");
  assert.ok(controllo > 0, "la rotta non controlla piu' di chi e' il progetto");
  assert.ok(controllo < distruzione, "distrugge prima di sapere di chi e'");
});

// ── LA DISTRUZIONE TOGLIE TUTTO ────────────────────────────────────────────

test("distruggiProgetto toglie i file, le righe collegate e la riga del progetto", () => {
  const i = POTA.indexOf("export const distruggiProgetto");
  const corpo = POTA.slice(i, POTA.indexOf("\n};", i));
  assert.match(corpo, /await cancellaFile\(id\)/, "non tocca i file su R2");
  assert.match(corpo, /LIVELLO_2\.map/, "non tocca le tabelle collegate");
  assert.match(corpo, /DELETE FROM "user_file"/, "non toglie le righe del registro");
  assert.match(corpo, /DELETE FROM "project"/, "non toglie la riga del progetto");
  assert.match(corpo, /await db\.batch\(istruzioni\)/, "non e' una transazione sola");
});

test("i file si tolgono PRIMA del database, anche nella funzione estratta", () => {
  // Al contrario, una riga cancellata seguita da uno spazio che fallisce
  // lascia file pagati per sempre e irraggiungibili.
  const i = POTA.indexOf("export const distruggiProgetto");
  const corpo = POTA.slice(i, POTA.indexOf("\n};", i));
  assert.ok(
    corpo.indexOf("cancellaFile(id)") < corpo.indexOf("db.batch("),
    "il database viene svuotato prima dei file",
  );
});

// ── IL REGISTRO NON E' PIU' L'UNICA FONTE ──────────────────────────────────

test("i file si cercano ANCHE su R2, non solo nel registro", () => {
  // ⚠️ Il 9/8 il registro conteneva ZERO righe mentre nel bucket c'erano 82
  // oggetti: cercarli solo nel registro voleva dire cancellare la riga del
  // progetto e lasciare i suoi file pagati per sempre.
  const i = POTA.indexOf("const cancellaFile = async");
  const corpo = POTA.slice(i, POTA.indexOf("\n};", i));
  assert.match(corpo, /storage\.elenca\(/, "non guarda il bucket");
  assert.match(corpo, /thumbs\/\$\{progettoId\}/);
  assert.match(corpo, /assets\/\$\{progettoId\}\//);
});

test("un registro vuoto non fa uscire prima di aver guardato il bucket", () => {
  const i = POTA.indexOf("const cancellaFile = async");
  const corpo = senzaCommenti(POTA.slice(i, POTA.indexOf("\n};", i)));
  const primaUscita = corpo.indexOf("if (!righe.length) return");
  const elenco = corpo.indexOf("storage.elenca(");
  assert.ok(elenco > 0 && elenco < primaUscita,
    "si esce quando il registro e' vuoto, senza aver guardato R2");
});

test("un bucket irraggiungibile lascia traccia invece di dire «niente da fare»", () => {
  const i = POTA.indexOf("const cancellaFile = async");
  const corpo = POTA.slice(i, POTA.indexOf("\n};", i));
  assert.match(corpo, /console\.error\("\[cestino\] elenco R2 fallito/);
});
