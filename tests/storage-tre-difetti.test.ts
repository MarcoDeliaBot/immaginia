import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// I TRE DIFETTI TROVATI DALLA CONTRO-VERIFICA (8/8 sera)
//
// 1. `byte_confermati` non scendeva MAI: cancellare liberava lo spazio su R2 ma
//    non il contatore. Non produce addebiti — va verso il chiuso — ma dopo
//    qualche mese il tetto si chiude su un bucket mezzo vuoto e ogni scrittura
//    viene rifiutata senza un solo byte vero dietro.
// 2. Tre percorsi scrivevano su R2 saltando la porta: `offload-sweep`,
//    `storage-health`, `selftest`. Il primo e' una POST che un amministratore
//    lancia con `?limite=` fino a mille progetti.
// 3. `/api/img/thumb` leggeva senza contare: il percorso piu' battuto del
//    prodotto stava fuori dal contatore Class B, che quindi misurava una
//    frazione delle letture e dichiarava di misurarle tutte.
// ─────────────────────────────────────────────────────────────────────────────

const RADICE = fileURLToPath(new URL("../src", import.meta.url));
const leggi = (p: string) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), "utf8");
const senzaCommenti = (s: string) =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const GUARDIA = leggi("../src/lib/server/storage-guard.ts");
const POTA = leggi("../src/lib/server/cestino-pota.ts");
const SPAZIO = leggi("../src/lib/server/spazio.ts");
const SWEEP = leggi("../src/lib/server/offload-sweep.ts");
const SALUTE = leggi("../src/lib/server/storage-health.ts");
const SELFTEST = leggi("../src/lib/storage/selftest.ts");
const THUMB = leggi("../src/app/api/img/thumb/[file]/route.ts");

/** Tutti i sorgenti sotto `src/`, cosi' una scansione non salta una cartella. */
const tuttiISorgenti = (): { percorso: string; testo: string }[] => {
  const trovati: { percorso: string; testo: string }[] = [];
  const scendi = (dir: string) => {
    for (const voce of readdirSync(dir)) {
      const pieno = join(dir, voce);
      if (statSync(pieno).isDirectory()) scendi(pieno);
      else if (/\.tsx?$/.test(voce)) {
        trovati.push({
          percorso: pieno.slice(RADICE.length + 1).replace(/\\/g, "/"),
          testo: readFileSync(pieno, "utf8"),
        });
      }
    }
  };
  scendi(RADICE);
  return trovati;
};

// ── 1. IL CONTATORE ADESSO SCENDE ──────────────────────────────────────────

test("esiste UNA sola funzione che fa scendere byte_confermati", () => {
  assert.match(GUARDIA, /export const dimenticaConTetto/);
  // Il decremento del globale e dell'utente sta li' dentro, non sparso.
  const corpo = GUARDIA.slice(
    GUARDIA.indexOf("export const dimenticaConTetto"),
    GUARDIA.indexOf("// ── LA PORTA"),
  );
  // ⚠️ Aggiornata l'8/8 sera: il clamp `GREATEST` e' stato tolto (poteva
  // sottrarre i byte di un file storico mai entrato nel conto) e sostituito
  // dalla provenienza. Vedi `tests/storage-provenienza.test.ts`.
  assert.equal(
    (corpo.match(/"byte_confermati" = "byte_confermati" - \$\{giu\}/g) ?? []).length,
    2,
    "devono scendere ENTRAMBI i contatori: il globale e quello dell'utente",
  );
  // ⚠️ Senza i commenti: questo file SPIEGA perche' il GREATEST e' stato
  // tolto, e la spiegazione contiene la parola.
  assert.doesNotMatch(senzaCommenti(corpo), /GREATEST/, "il clamp non deve tornare");
});

test("la riga di user_file e' il PERMESSO di sottrarre", () => {
  // ⚠️ E' cio' che rende l'operazione ripetibile senza danni: se la DELETE non
  // tocca niente, non si sottrae niente. Chiamarla due volte non scala due volte.
  const corpo = senzaCommenti(GUARDIA);
  const i = corpo.indexOf("dimenticaConTetto");
  const pezzo = corpo.slice(i, i + 2000);
  assert.match(pezzo, /DELETE FROM "user_file"[\s\S]{0,80}RETURNING "peso","conteggiato_nel_budget"/);
  assert.match(pezzo, /if \(!tolte\.length\) return false;/);
});

test("l'uscita rispetta l'ordine dei lock di tutto il resto", () => {
  const corpo = GUARDIA.slice(GUARDIA.indexOf("export const dimenticaConTetto"));
  const globale = corpo.indexOf('"storage_budget"');
  const file = corpo.indexOf('"user_file"');
  const utente = corpo.indexOf('"storage_utente"');
  assert.ok(globale >= 0 && file > globale, "il globale non e' bloccato per primo");
  assert.ok(utente > globale, "l'utente e' bloccato prima del globale");
});

test("la potatura del cestino scala i byte NELLA STESSA istruzione della DELETE", () => {
  // Due istruzioni separate lascerebbero possibile lo stato «riga tolta,
  // contatore no» — che nessuno correggerebbe piu'.
  const i = POTA.indexOf('WITH "tolte" AS (');
  assert.ok(i > 0, "la potatura non usa la forma con la CTE");
  const pezzo = POTA.slice(i, i + 2200);
  assert.match(pezzo, /DELETE FROM "user_file"/);
  assert.match(pezzo, /RETURNING "userId", "peso", "conteggiato_nel_budget"/);
  assert.match(pezzo, /UPDATE "storage_utente"/);
  assert.match(pezzo, /UPDATE "storage_budget"/);
});

test("la potatura blocca la riga globale per PRIMA cosa", () => {
  // ⚠️ Senza, questa transazione prenderebbe i lock in ordine inverso rispetto
  // al tetto e le due potrebbero aspettarsi a vicenda per sempre.
  const inizio = POTA.indexOf("const istruzioni = [");
  const primaEsecuzione = POTA.indexOf("db.execute(", inizio);
  const pezzo = POTA.slice(primaEsecuzione, primaEsecuzione + 120);
  assert.match(pezzo, /"storage_budget"[\s\S]{0,40}FOR UPDATE/,
    "la prima istruzione del lotto non e' il lock globale");
});

test("dimenticaFile passa dall'uscita, non dalla DELETE nuda", () => {
  assert.match(SPAZIO, /await dimenticaConTetto\(chiave\)/);
  assert.doesNotMatch(senzaCommenti(SPAZIO), /DELETE FROM "user_file"/,
    "spazio.ts cancella ancora la riga per conto suo");
});

test("l'immagine generata che si ritira toglie ANCHE la riga", () => {
  // Prima ritirava l'oggetto e lasciava la riga: quota mangiata per sempre,
  // senza nessun file dietro.
  const gen = leggi("../src/lib/server/immagini-generate.ts");
  const i = gen.indexOf("ritiro l'oggetto");
  const pezzo = gen.slice(i, i + 700);
  assert.match(pezzo, /getStorage\(\)\.delete\(chiave\)/);
  assert.match(pezzo, /dimenticaFile\(chiave\)/);
  assert.ok(
    pezzo.indexOf("delete(chiave)") < pezzo.indexOf("dimenticaFile(chiave)"),
    "la riga si toglie PRIMA di cancellare l'oggetto: cosi' si perde la traccia",
  );
});

// ── 2. NESSUNO SCRIVE PIU' SU R2 SALTANDO LA PORTA ─────────────────────────

test("in TUTTO src/ nessuno chiama put() sullo storage fuori dalla guardia", () => {
  // ⚠️ La prova che vale piu' di tutte, e che prima non c'era: il cancello
  // esistente guardava UNA rotta, quindi non vedeva i tre percorsi che
  // scrivevano di nascosto. Questa guarda l'albero intero.
  const colpevoli = tuttiISorgenti()
    .filter((f) => f.percorso !== "lib/server/storage-guard.ts")
    .filter((f) => /(?:storage|getStorage\(\))\.put\(/.test(senzaCommenti(f.testo)))
    .map((f) => f.percorso);
  assert.deepEqual(colpevoli, [],
    `questi scrivono su R2 saltando la porta: ${colpevoli.join(", ")}`);
});

test("la bonifica delle immagini in linea passa dal tetto", () => {
  assert.match(SWEEP, /scriviConTetto\(\{/);
  assert.match(SWEEP, /userId: riga\.userId/,
    "i byte devono contare sulla quota del proprietario");
  assert.match(SWEEP, /select id, name, "userId"/,
    "la query non porta il proprietario");
});

test("le due sonde passano dalla porticina, che rispetta le scritture chiuse", () => {
  assert.match(SALUTE, /scriviSonda\(/);
  assert.match(SELFTEST, /scriviSonda\(/);
  const corpo = GUARDIA.slice(GUARDIA.indexOf("export const scriviSonda"));
  assert.match(corpo, /"scritture_bloccate" = false/,
    "la sonda scriverebbe anche a scritture chiuse");
  assert.match(corpo, /"class_a_periodo" \+ 1 <= \$\{tettoClassA\("sistema"\)\}/,
    "la sonda non conta la sua operazione");
});

test("la sonda di salute usa una chiave FISSA, o accumula orfani", () => {
  // Con `health-${Date.now()}.txt` ogni cancellazione fallita lasciava un
  // oggetto pagato che nessun registro conosce — prodotto proprio dallo
  // strumento che serve a controllare la salute.
  assert.match(SALUTE, /const key = "_diagnostica\/health\.txt"/);
  assert.doesNotMatch(senzaCommenti(SALUTE), /health-\$\{Date\.now\(\)\}/);
});

// ── 3. LE MINIATURE SI CONTANO ─────────────────────────────────────────────

test("la miniatura prenota la lettura prima di leggere", () => {
  // ⚠️ Si cerca `await prenotaLettura`, NON `prenotaLettura`: il secondo trova
  // per prima la riga di import, che sta in cima al file e quindi precede
  // qualunque cosa. La prova sarebbe passata anche senza la chiamata — passare
  // per il motivo sbagliato e' peggio di fallire.
  const i = THUMB.indexOf("await prenotaLettura");
  const j = THUMB.indexOf("storage.get(");
  assert.ok(i > 0, "la miniatura non conta la lettura");
  assert.ok(i < j, "conta DOPO aver letto: troppo tardi");
});

test("col tetto pieno la miniatura risponde 503, non 404", () => {
  // ⚠️ Un 404 insegnerebbe alla cache e ai client che la miniatura NON ESISTE,
  // e resterebbe sbagliato per trenta giorni.
  const i = THUMB.indexOf("await prenotaLettura");
  const pezzo = THUMB.slice(i, i + 500);
  assert.match(pezzo, /status: 503/);
  assert.match(pezzo, /"retry-after"/);
  assert.match(pezzo, /cache-control": "no-store"/,
    "un 503 cachato bloccherebbe la miniatura anche dopo che il tetto si riapre");
});

test("le letture si prenotano a BLOCCHI, non una per una", () => {
  // Una scrittura su Postgres per ogni miniatura metterebbe tutte le letture in
  // fila sulla stessa riga, e si pagherebbe Neon per sorvegliare Cloudflare.
  const corpo = GUARDIA.slice(GUARDIA.indexOf("const LOTTI = ["));
  assert.match(corpo, /"class_b_periodo" \+ \$\{quante\}/);
  // ⚠️ Il blocco parte PICCOLO: su Vercel le istanze sono tante e brevi, e una
  // che ne prende cento per servirne cinque porta il contatore a sette milioni
  // senza che nessuno abbia letto niente — e da li' ogni immagine fa 503.
  assert.match(corpo, /const LOTTI = \[5, 20, 100\]/);
  assert.match(corpo, /lettureDisponibili -= 1;/);
});

test("il blocco si azzera al cambio di periodo", () => {
  // Un blocco vecchio darebbe il diritto di spendere operazioni di un conto che
  // non esiste piu'.
  const corpo = GUARDIA.slice(GUARDIA.indexOf("export const prenotaLettura"));
  assert.match(corpo, /periodoDelLotto !== ora/);
  assert.match(corpo, /lettureDisponibili = 0;/);
});

test("il blocco si prenota PRIMA di spenderlo", () => {
  // ⚠️ Se l'istanza muore con operazioni non usate le abbiamo contate senza
  // averle fatte: si sbaglia verso il chiuso. Contarle dopo perderebbe il conto
  // di letture gia' fatte, e quelle sono soldi veri.
  const corpo = GUARDIA.slice(GUARDIA.indexOf("export const prenotaLettura"));
  const update = corpo.indexOf('class_b_periodo" + ${quante}');
  const assegna = corpo.indexOf("lettureDisponibili = quante - 1");
  assert.ok(update > 0 && assegna > update,
    "il blocco viene distribuito prima di essere prenotato");
});
