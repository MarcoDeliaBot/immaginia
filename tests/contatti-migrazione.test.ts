import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// LA MIGRAZIONE DELLE RICHIESTE DI CONTATTO (voce 36, 13/8)
//
// ── PERCHÉ UNA PROVA SUL TESTO E NON SUL DATABASE ──
// Perché su questa macchina il database non c'è: `.env.local` non punta a Neon,
// e ogni query esce con «Error connecting to database». Una prova che pretende
// Postgres qui non fallirebbe — non girerebbe proprio, e sarebbe una copertura
// che tutti credono di avere. Quello che si può verificare senza database è
// **la forma della migrazione**, ed è esattamente dove stanno i due modi in cui
// questa può fare danno.
//
// ── I DUE DANNI CHE QUESTA PROVA ESISTE PER FERMARE ──
//
// 1. ⚠️ **UN INDICE UNICO NON PARZIALE SAREBBE UN «NO» PER SEMPRE.** Il vincolo
//    serve a impedire DUE richieste aperte fra le stesse due persone. Scritto
//    senza `WHERE "stato" = 'in_attesa'` impedirebbe anche la seconda richiesta
//    dopo un rifiuto o un ritiro: cioè trasformerebbe «no, non adesso» in «non
//    scriverai mai più a questa persona». Il database lo accetterebbe senza
//    dire niente, e il difetto si vedrebbe mesi dopo, addosso a un utente.
//
// 2. ⚠️ **LE DUE STRADE DEVONO DIRE LA STESSA COSA.** Lo schema arriva da due
//    parti: il pulsante «Esegui la migrazione» in `/admin` e il bootstrap
//    automatico `ensureContattiTables()` alla prima richiesta. Se divergono, il
//    database prende la forma di chi arriva primo — ed è una differenza che
//    nessun errore segnala.
//
// ── E LA PROVA PORTA IL SUO CONTROLLO POSITIVO ──
// «Zero differenze» vale solo se la sonda sa leggere. Un riconoscitore che
// smette di trovare il blocco troverebbe zero problemi e scriverebbe verde: è
// la verifica che passa per il motivo sbagliato. Qui si asserisce PRIMA di
// tutto di aver letto qualcosa di sensato.
// ─────────────────────────────────────────────────────────────────────────────

const leggi = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const migrazioni = leggi("../src/lib/server/admin-migrations.ts");
const rete = leggi("../src/db/ensure-product-tables.ts");

/** Il corpo della v61, isolato dal resto del file. */
const corpoV61 = (): string => {
  const inizio = migrazioni.indexOf("const v61 = async () => {");
  assert.ok(inizio > 0, "il blocco v61 non c'è più: la sonda non ha niente da leggere");
  const fine = migrazioni.indexOf("\n};", inizio);
  assert.ok(fine > inizio, "il blocco v61 non si chiude come previsto");
  return migrazioni.slice(inizio, fine);
};

/** Il corpo di `ensureContattiTables`, isolato. */
const corpoRete = (): string => {
  const inizio = rete.indexOf("export const ensureContattiTables");
  assert.ok(inizio > 0, "il bootstrap dei contatti non c'è più");
  const fine = rete.indexOf("\n};", inizio);
  assert.ok(fine > inizio, "il bootstrap non si chiude come previsto");
  return rete.slice(inizio, fine);
};

test("la sonda legge davvero i due blocchi (controllo positivo)", () => {
  const v61 = corpoV61();
  const boot = corpoRete();
  // Se questi due numeri crollassero a zero, tutte le prove sotto direbbero
  // «nessun problema» leggendo il vuoto.
  assert.ok(v61.length > 400, `la v61 letta è lunga ${v61.length} caratteri: troppo poco`);
  assert.ok(boot.length > 400, `il bootstrap letto è lungo ${boot.length} caratteri: troppo poco`);
  assert.ok(v61.includes("richiesta_contatto"), "la v61 non nomina la tabella");
  assert.ok(boot.includes("richiesta_contatto"), "il bootstrap non nomina la tabella");
});

test("la migrazione è ripetibile: ogni istruzione porta IF NOT EXISTS", () => {
  for (const [nome, corpo] of [["v61", corpoV61()], ["bootstrap", corpoRete()]] as const) {
    const creazioni = corpo.match(/CREATE\s+(?:UNIQUE\s+)?(?:TABLE|INDEX)[\s\S]*?(?=\n|$)/gi) ?? [];
    assert.ok(creazioni.length >= 5, `${nome}: trovate solo ${creazioni.length} istruzioni`);
    for (const istruzione of creazioni) {
      assert.match(
        istruzione,
        /IF NOT EXISTS/i,
        `${nome}: «${istruzione.trim().slice(0, 60)}…» non è ripetibile`,
      );
    }
    // Niente di distruttivo: una migrazione additiva non cancella e non altera.
    assert.doesNotMatch(corpo, /\bDROP\b/i, `${nome}: contiene un DROP`);
    assert.doesNotMatch(corpo, /\bDELETE\b/i, `${nome}: contiene un DELETE`);
    assert.doesNotMatch(corpo, /\bTRUNCATE\b/i, `${nome}: contiene un TRUNCATE`);
  }
});

test("l'indice unico è PARZIALE: un rifiuto non diventa un «mai più»", () => {
  for (const [nome, corpo] of [["v61", corpoV61()], ["bootstrap", corpoRete()]] as const) {
    const unico = corpo.match(/CREATE UNIQUE INDEX[\s\S]*?(?=`|\n\s*`)/i)?.[0] ?? "";
    assert.ok(unico, `${nome}: nessun indice unico trovato`);
    assert.match(
      unico,
      /"mittenteId",\s*"destinatarioId"/,
      `${nome}: l'indice unico non è sulla coppia mittente/destinatario`,
    );
    // ⚠️ È QUESTA la riga che conta: senza `WHERE`, dopo un rifiuto non si
    // potrebbe più riscrivere a quella persona, mai.
    assert.match(
      unico,
      /WHERE\s+"stato"\s*=\s*'in_attesa'/,
      `${nome}: l'indice unico NON è parziale — dopo un rifiuto la coppia resterebbe bloccata per sempre`,
    );
  }
});

test("le due strade creano la stessa tabella, con le stesse colonne", () => {
  const colonne = (corpo: string) => {
    const tabella = corpo.match(/CREATE TABLE IF NOT EXISTS "richiesta_contatto" \(([\s\S]*?)\)\s*`/i);
    assert.ok(tabella, "la CREATE TABLE non si legge");
    return new Set(
      [...tabella[1].matchAll(/"([A-Za-z]+)"\s+(?:text|boolean|timestamp)/g)].map((m) => m[1]),
    );
  };
  const daMigrazione = colonne(corpoV61());
  const daRete = colonne(corpoRete());
  assert.ok(daMigrazione.size >= 10, `lette solo ${daMigrazione.size} colonne dalla migrazione`);
  assert.deepEqual(
    [...daMigrazione].sort(),
    [...daRete].sort(),
    "il pulsante di /admin e il bootstrap automatico creano due tabelle diverse",
  );
  // Le colonne che il codice legge davvero: se una sparisse, ogni lettura
  // morirebbe con un 42703 e il contatto risponderebbe «non disponibile».
  for (const attesa of [
    "id",
    "mittenteId",
    "destinatarioId",
    "motivo",
    "messaggio",
    "stato",
    "letta",
    "impronta",
    "createdAt",
    "updatedAt",
  ]) {
    assert.ok(daMigrazione.has(attesa), `manca la colonna «${attesa}»`);
  }
  // ⚠️ E nessuna colonna che assomigli a un indirizzo di posta: il canale
  // esiste proprio per non farne circolare, e questo è il punto in cui una
  // colonna di troppo entrerebbe senza che nessuno se ne accorga.
  for (const colonna of daMigrazione) {
    assert.doesNotMatch(colonna, /mail/i, `la tabella ha una colonna «${colonna}»`);
  }
});

test("la migrazione è dichiarata e viene eseguita", () => {
  // ⚠️ Dichiararla nell'elenco non è formalità: il pulsante di /admin mostra i
  // nomi arrivati, e un elenco che non cambia quando cambia lo schema non dice
  // se la corsa ha portato la tabella nuova o se stai guardando il codice di ieri.
  assert.match(
    migrazioni,
    /"richiesta_contatto",/,
    "la tabella non è in MIGRATED_TABLES: il pannello non saprebbe dire se è arrivata",
  );
  assert.match(
    migrazioni,
    /\n\s*await v61\(\);/,
    "la v61 è definita ma nessuno la chiama: la migrazione non girerebbe mai",
  );
});
