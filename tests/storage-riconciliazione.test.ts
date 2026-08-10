import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { GIORNO_RINNOVO, periodoDi } from "../src/features/storage/prenotazione-logica";
import {
  registraPagineSpese,
  scansionaCon,
} from "../src/lib/server/storage-riconciliazione";

// ─────────────────────────────────────────────────────────────────────────────
// LA RICONCILIAZIONE IN SOLA OSSERVAZIONE, E IL PERIODO VERO (9/8)
//
// Marco ha mandato le schermate del pannello Cloudflare, e dentro c'erano due
// cose: quanto spazio e' occupato (238,24 MB su 10 GB fra i due bucket) e —
// non richiesto ma decisivo — che il periodo di fatturazione va **dal 16 al
// 16**, non dal primo del mese.
// ─────────────────────────────────────────────────────────────────────────────

// ⚠️ SI NORMALIZZA IN LETTURA, e non è pignoleria: su Windows il clone tiene
// i file in CRLF (`core.autocrlf=true`), quindi ogni ancora scritta con una
// barra-n non combacia con niente. Il controllo positivo qui sotto — quello
// che rimette la condizione tolta per verificare che la prova SCATTI — falliva
// per questo, e falliva **solo su Windows**: su GitHub il checkout è in LF e la
// corsa restava verde. Una prova che passa in CI e cade sulla macchina di chi
// lavora è peggio di una rossa in tutti e due i posti: sembra un difetto del
// codice appena scritto, e ci si perde dietro.
const leggi = (p: string) =>
  readFileSync(new URL(p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const senzaCommenti = (s: string) =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const SCANSIONE = leggi("../src/lib/server/storage-riconciliazione.ts");
const ROTTE = leggi("../src/app/api/[[...route]]/maintenance.ts");
const PANNELLO = leggi("../src/app/admin/admin-storage-panel.tsx");

// ── IL PERIODO NON E' IL MESE DI CALENDARIO ────────────────────────────────

test("il periodo si rinnova il 16, non il primo del mese", () => {
  // ⚠️ Col mese di calendario il contatore si azzerava il 1º agosto mentre
  // Cloudflare no: dal 16 luglio al 1º agosto 900.000 operazioni, dal 1º al 16
  // altre 900.000, e per Cloudflare erano 1,8 milioni dentro un ciclo da un
  // milione. Il tetto permetteva quasi il doppio di quello che dichiarava.
  assert.equal(GIORNO_RINNOVO, 16);
  // Il 15 agosto appartiene ancora al ciclo aperto il 16 luglio.
  assert.equal(periodoDi(new Date("2026-08-15T12:00:00Z")), "2026-07");
  // Il 16 agosto ne apre uno nuovo.
  assert.equal(periodoDi(new Date("2026-08-16T00:00:00Z")), "2026-08");
  assert.equal(periodoDi(new Date("2026-08-31T23:59:59Z")), "2026-08");
});

test("il primo del mese NON apre un periodo nuovo", () => {
  // E' esattamente il caso che produceva il doppio conteggio.
  assert.equal(
    periodoDi(new Date("2026-08-01T00:00:00Z")),
    periodoDi(new Date("2026-07-20T00:00:00Z")),
    "il 1º agosto e il 20 luglio devono stare nello stesso ciclo",
  );
});

test("il cambio d'anno non rompe il periodo", () => {
  assert.equal(periodoDi(new Date("2027-01-10T00:00:00Z")), "2026-12");
  assert.equal(periodoDi(new Date("2027-01-16T00:00:00Z")), "2027-01");
});

test("due istanti dentro lo stesso ciclo danno la stessa stringa", () => {
  const a = periodoDi(new Date("2026-08-16T00:00:00Z"));
  const b = periodoDi(new Date("2026-09-15T23:00:00Z"));
  assert.equal(a, b, "il ciclo 16/8-16/9 deve avere un nome solo");
});

// ── LA SCANSIONE NON SCRIVE ────────────────────────────────────────────────

test("la scansione NON tocca R2: niente put, niente delete", () => {
  // ⚠️ E' la garanzia che la rende sicura da lanciare anche quando non si sa
  // cosa aspettarsi. Il primo disegno che cancellava in automatico e' stato
  // respinto tre volte, e ogni volta perche' una decisione presa su
  // un'osservazione parziale distrugge roba vera.
  const codice = senzaCommenti(SCANSIONE);
  assert.doesNotMatch(codice, /\.put\(/, "la scansione scrive su R2");
  assert.doesNotMatch(codice, /\.delete\(/, "la scansione cancella da R2");
});

test("la scansione NON tocca il registro ne' i contatori dei byte", () => {
  const codice = senzaCommenti(SCANSIONE);
  assert.doesNotMatch(codice, /DELETE FROM/i, "la scansione cancella righe");
  assert.doesNotMatch(codice, /INSERT INTO/i, "la scansione scrive righe");
  assert.doesNotMatch(codice, /byte_confermati/, "la scansione tocca i byte");
  assert.doesNotMatch(codice, /scritture_bloccate/, "la scansione apre o chiude");
  // L'unica scrittura ammessa e' il conteggio delle operazioni gia' spese.
  const scritture = codice.match(/UPDATE "storage_budget"/g) ?? [];
  assert.equal(scritture.length, 1, "c'e' piu' di una scrittura");
  assert.match(codice, /"class_a_periodo" \+ \$\{pagine\}/);
});

test("un conteggio parziale si DICHIARA, e non cerca fantasmi", () => {
  // ⚠️ Con un elenco troncato ogni chiave non ancora vista sembrerebbe sparita,
  // e il pannello annuncerebbe una catastrofe che non esiste.
  assert.match(SCANSIONE, /completa = false;/);
  assert.match(SCANSIONE, /if \(completa\) \{/);
  assert.match(PANNELLO, /Conteggio PARZIALE/);
});

test("senza registro non si risponde, invece di dire «sono tutti orfani»", () => {
  // Un confronto con un registro vuoto darebbe la bugia piu' allarmante
  // possibile.
  const i = SCANSIONE.indexOf("Non riesco a leggere il registro");
  assert.ok(i > 0, "manca il rifiuto quando il registro non si legge");
  assert.match(SCANSIONE.slice(i - 400, i), /catch/);
});

test("il numero da dichiarare e' quello MISURATO SU R2, non quello del registro", () => {
  // E' lo spazio che Cloudflare fattura, orfani compresi.
  assert.match(SCANSIONE, /byteDaDichiarare: byte,/);
  assert.doesNotMatch(SCANSIONE, /byteDaDichiarare: byteRegistrati/);
});

// ─────────────────────────────────────────────────────────────────────────────
// LE PAGINE SPESE SI CONTANO SEMPRE, ANCHE VICINO AL TETTO (10/8)
//
// Il difetto: la `UPDATE` che registrava le pagine portava
// `AND "class_a_periodo" + pagine <= tetto`. Vicino al tetto nessuna riga
// combaciava, l'aggiornamento non toccava niente, e le pagine **gia' chieste a
// R2 e gia' fatturate** sparivano dal registro. Cioe' il conteggio si buttava
// via ESATTAMENTE quando serviva: il sistema si credeva piu' lontano dal tetto
// di quanto fosse, e il tetto smetteva di proteggere nel momento in cui doveva.
//
// E c'era una seconda perdita, piu' silenziosa: le due uscite d'errore —
// registro illeggibile, bucket irraggiungibile — tornavano prima di arrivare
// alla `UPDATE`. Un bucket che smette di rispondere alla decima pagina lasciava
// dieci operazioni spese e zero contate.
// ─────────────────────────────────────────────────────────────────────────────

test("le pagine spese si registrano SENZA condizione sul tetto", () => {
  const codice = senzaCommenti(SCANSIONE);
  assert.match(codice, /"class_a_periodo" \+ \$\{pagine\}/,
    "non si registrano piu' le pagine spese");
  assert.doesNotMatch(
    codice,
    /class_a_periodo" \+ \$\{pagine\} <=/,
    "la registrazione e' di nuovo condizionata al tetto: vicino al tetto il conto si butta via",
  );
  // ⚠️ E il tetto non deve proprio comparire in questa funzione: se torna,
  // torna anche la tentazione di condizionarci la scrittura.
  assert.doesNotMatch(codice, /tettoClassA/,
    "il tetto e' tornato dentro la registrazione delle pagine");
});

test("il controllo sulla condizione tolta SCATTA davvero", () => {
  // ⚠️ Controllo positivo: rimessa la condizione, la prova qui sopra fallisce.
  const codice = senzaCommenti(SCANSIONE);
  const vecchio = codice.replace(
    '"class_a_periodo" + ${pagine}\n       WHERE "id" = \'globale\'',
    '"class_a_periodo" + ${pagine}\n       WHERE "id" = \'globale\' AND "class_a_periodo" + ${pagine} <=',
  );
  assert.notEqual(vecchio, codice, "la mutazione non ha cambiato niente");
  assert.match(vecchio, /class_a_periodo" \+ \$\{pagine\} <=/);
});

// ── E QUI SI ESEGUE, NON SI LEGGE (10/8, terzo giro) ───────────────────────
//
// Marco: «correggi entrambi i casi con prove esecutive». Le due cose sbagliate
// — contare una pagina che ha dato ERRORE, e scrivere il conto nel periodo
// vecchio — non si vedono guardando il sorgente: si vedono **eseguendolo** e
// osservando con quale numero, e in che ordine, viene chiamato il contatore.
// Per questo `scansionaCon` prende le sue dipendenze in ingresso.

/** Un bucket finto: `pagine` risposte, poi (se richiesto) un errore. */
const bucketFinto = (opts: { pagine: number; poiErrore?: boolean }) => {
  let chiamate = 0;
  return {
    get chiamate() {
      return chiamate;
    },
    elenca: async () => {
      chiamate += 1;
      if (chiamate > opts.pagine) {
        if (opts.poiErrore) throw new Error("R2 ha chiuso la connessione");
        return { oggetti: [], proseguiDa: null };
      }
      return {
        oggetti: [{ chiave: `k${chiamate}`, peso: 10, etag: null, modificatoIl: null }],
        // L'ultima pagina non ha seguito, a meno che dopo debba arrivare l'errore.
        proseguiDa: chiamate < opts.pagine || opts.poiErrore ? `cursore${chiamate}` : null,
      };
    },
  };
};

test("una pagina che va in ERRORE viene contata lo stesso", async () => {
  // ⚠️ Una richiesta che parte e fallisce a meta' Cloudflare l'ha comunque
  // vista: un timeout, un 500, una connessione caduta durante la risposta sono
  // operazioni **fatturate**. Contarle dopo la risposta vuol dire perderle, e
  // le operazioni perse sono esattamente quelle che poi arrivano in fattura.
  const bucket = bucketFinto({ pagine: 2, poiErrore: true });
  const registrate: number[] = [];
  const esito = await scansionaCon({
    elenca: bucket.elenca,
    leggiRegistro: async () => [],
    registraPagine: async (n) => {
      registrate.push(n);
    },
  });
  assert.equal(esito.ok, false, "un bucket che si rompe non deve dare un esito buono");
  assert.equal(bucket.chiamate, 3, "il bucket doveva essere interrogato tre volte");
  assert.deepEqual(registrate, [3], "la terza chiamata, quella fallita, non e' stata contata");
});

test("se la PRIMA chiamata fallisce, quella si conta comunque", async () => {
  const registrate: number[] = [];
  const esito = await scansionaCon({
    elenca: async () => {
      throw new Error("subito giu'");
    },
    leggiRegistro: async () => [],
    registraPagine: async (n) => {
      registrate.push(n);
    },
  });
  assert.equal(esito.ok, false);
  assert.deepEqual(registrate, [1]);
});

test("senza registro non si chiede NIENTE al bucket, e si conta zero", async () => {
  // L'uscita piu' a monte: se il registro non si legge non si va avanti, quindi
  // non e' stata spesa nessuna operazione e non ce n'e' da contare.
  let chiamate = 0;
  const registrate: number[] = [];
  const esito = await scansionaCon({
    elenca: async () => {
      chiamate += 1;
      return { oggetti: [], proseguiDa: null };
    },
    leggiRegistro: async () => {
      throw new Error("registro illeggibile");
    },
    registraPagine: async (n) => {
      registrate.push(n);
    },
  });
  assert.equal(esito.ok, false);
  assert.match(esito.errore ?? "", /registro/);
  assert.equal(chiamate, 0);
  assert.deepEqual(registrate, [0], "il finally deve passare comunque, con zero");
});

test("una scansione che finisce bene conta esattamente le sue pagine", async () => {
  // Controllo positivo del conteggio: se contasse male, il numero qui sotto
  // sarebbe diverso e le due prove sopra non se ne accorgerebbero.
  const bucket = bucketFinto({ pagine: 3 });
  const registrate: number[] = [];
  const esito = await scansionaCon({
    elenca: bucket.elenca,
    leggiRegistro: async () => [{ chiave: "k1", peso: 10 }],
    registraPagine: async (n) => {
      registrate.push(n);
    },
  });
  assert.equal(esito.ok, true);
  assert.equal(esito.completa, true);
  assert.equal(esito.pagine, 3);
  assert.deepEqual(registrate, [3]);
  // k2 e k3 sono su R2 e non nel registro: orfani. k1 c'e' in tutti e due.
  assert.equal(esito.orfani, 2);
  assert.equal(esito.fantasmi, 0);
});

test("il periodo si ALLINEA prima di sommare le pagine", async () => {
  // ⚠️ Il difetto: la prima operazione fatta dopo il giorno 16 veniva sommata
  // al contatore del ciclo VECCHIO, che il primo allineamento successivo
  // azzerava pochi istanti dopo. Spese davvero, contate mai. L'ordine e' la
  // cosa che conta, e l'ordine si osserva solo eseguendo.
  const ordine: string[] = [];
  await registraPagineSpese(4, {
    allinea: async () => {
      ordine.push("allinea");
    },
    somma: async (n) => {
      ordine.push(`somma:${n}`);
    },
  });
  assert.deepEqual(ordine, ["allinea", "somma:4"]);
});

test("con zero pagine non si scrive NIENTE", async () => {
  const ordine: string[] = [];
  await registraPagineSpese(0, {
    allinea: async () => {
      ordine.push("allinea");
    },
    somma: async () => {
      ordine.push("somma");
    },
  });
  assert.deepEqual(ordine, [], "una scansione che non ha chiesto niente non deve toccare il contatore");
});

test("un contatore che non risponde NON fa fallire la scansione", async () => {
  // Il conteggio delle operazioni e' importante, ma non piu' della lettura: se
  // il database non risponde, la scansione deve comunque riferire cosa ha visto.
  const esito = await scansionaCon({
    elenca: async () => ({ oggetti: [], proseguiDa: null }),
    leggiRegistro: async () => [],
    registraPagine: async () => {
      throw new Error("Postgres giu'");
    },
  });
  assert.equal(esito.ok, true);
});

// ── IL PULSANTE ────────────────────────────────────────────────────────────

test("la scansione ha una rotta sua, in POST e da superuser", () => {
  assert.match(ROTTE, /\.post\("\/storage-scansione", scansionaStorage\)/);
  const i = ROTTE.indexOf("const scansionaStorage = async (c: Ctx)");
  assert.ok(i > 0, "manca il gestore");
  assert.match(ROTTE.slice(i, ROTTE.indexOf("\n};", i)), /allowAdminSuper\(c\)/);
});

test("il campo si riempie DA SOLO col numero misurato", () => {
  // ⚠️ Era l'unico passo che chiedeva a una persona di leggere un pannello
  // esterno e trascrivere una cifra, cioe' il punto in cui si sbaglia.
  assert.match(PANNELLO, /setGb\(inGigabyte\(s\.byteDaDichiarare\)\)/);
});

test("il riquadro dice che la scansione non ha scritto niente", () => {
  assert.match(PANNELLO, /non ha scritto niente/);
});

test("il numero misurato si manda ESATTO, non riconvertito dal testo", () => {
  // ⚠️ Alla prima prova vera 20,6 MB misurati sono diventati 20,4 dichiarati:
  // un gigabyte con tre decimali ha una granularita' di 1,07 MB, e la perdita
  // va nella direzione sbagliata — il tetto si crede piu' libero di quanto sia.
  assert.match(PANNELLO, /const nonToccato = byteMisurati !== null && gb === inGigabyte\(byteMisurati\)/);
  assert.match(PANNELLO, /nonToccato\s*\?\s*byteMisurati/);
});

// ── IL PULSANTE SI DEVE VEDERE (9/8 sera) ──────────────────────────────────
//
// Marco l'ha trovato provando davvero: «Non ho potuto eseguire "Conta quello
// che c'è davvero su R2": il comando non compare». Il pulsante stava dentro il
// riquadro mostrato solo a scritture CHIUSE, quindi per fare una lettura che
// non scrive niente bisognava prima fermare i caricamenti di tutti. Uno
// strumento innocuo nascosto dietro un gesto pericoloso: e siccome nessuno
// chiude le scritture in produzione per curiosita', il pulsante non esisteva.

const CANCELLO = "{stato?.ok && (";
const BOX_COMANDI = '<div className="space-y-3 rounded-xl border border-adm-bordo p-4">';

/** Dove apre il cancello che decide se il riquadro dei comandi esiste. */
const cancelloDeiComandi = (sorgente: string) => {
  const box = sorgente.indexOf(BOX_COMANDI);
  assert.ok(box > 0, "il riquadro dei comandi non c'e' piu'");
  // ⚠️ Il cancello e' la condizione IMMEDIATAMENTE sopra il riquadro: cercare
  // `{stato?.ok && (` andrebbe a pescare il blocco dello stato piu' in alto
  // appena qualcuno rimette una condizione qui, e la prova passerebbe sempre.
  const apre = sorgente.lastIndexOf("{stato", box);
  assert.ok(apre > 0 && apre < box, "il riquadro dei comandi non ha un cancello");
  return apre;
};

/** Ritaglia dal cancello fino al pulsante della scansione. */
const riquadroComandi = (sorgente: string) => {
  const apre = cancelloDeiComandi(sorgente);
  const bottone = sorgente.indexOf("Conta quello che c", apre);
  assert.ok(bottone > apre, "il pulsante della scansione non e' nei comandi");
  return sorgente.slice(apre, bottone);
};

test("la scansione si vede ANCHE con le scritture aperte", () => {
  // Fra l'apertura del riquadro e il pulsante non ci deve essere nessuna
  // condizione sulle scritture: se c'e', il pulsante sparisce quando servono.
  assert.doesNotMatch(
    riquadroComandi(PANNELLO),
    /scrittureBloccate/,
    "la scansione e' di nuovo nascosta dietro le scritture chiuse",
  );
});

test("il controllo sulla scansione visibile SCATTA davvero", () => {
  // ⚠️ Controllo positivo: rimesso il vecchio cancello, la prova qui sopra
  // deve fallire. Senza questa riga non saprei se sta guardando dove credo.
  // ⚠️ Si taglia per INDICE, non con `replace` su un pezzo di testo: il file
  // ha i fine-riga di Windows, e un'ancora scritta con `\n` non combacia mai —
  // la mutazione non sarebbe avvenuta e la prova sarebbe passata a vuoto.
  const apre = cancelloDeiComandi(PANNELLO);
  assert.equal(PANNELLO.slice(apre, apre + CANCELLO.length), CANCELLO);
  const vecchio =
    PANNELLO.slice(0, apre) +
    "{stato?.ok && stato.scrittureBloccate && (" +
    PANNELLO.slice(apre + CANCELLO.length);
  assert.notEqual(vecchio, PANNELLO, "la mutazione non ha cambiato niente");
  assert.match(riquadroComandi(vecchio), /scrittureBloccate/);
});

test("il campo da dichiarare e la riapertura restano a scritture CHIUSE", () => {
  // L'altra meta': riaprire quando sono gia' aperte non vuol dire niente.
  const gate = PANNELLO.indexOf("{stato.scrittureBloccate && (");
  assert.ok(gate > 0, "il cancello sulla riapertura e' sparito");
  assert.ok(
    gate > PANNELLO.indexOf("Conta quello che c"),
    "il cancello e' finito PRIMA della scansione",
  );
  assert.ok(
    PANNELLO.indexOf("Apri le scritture", gate) > gate,
    "la riapertura non e' piu' dentro il cancello",
  );
  assert.ok(
    PANNELLO.indexOf('htmlFor="gb-occupati"', gate) > gate,
    "il campo dei gigabyte non e' piu' dentro il cancello",
  );
});

test("il riquadro dice che la scansione vede UN BUCKET SOLO", () => {
  // ⚠️ Le credenziali dell'applicazione sono legate al bucket di Immaginia, ma
  // i 10 GB gratuiti si contano per ACCOUNT: senza questa riga il campo — che
  // chiede il totale dell'account — verrebbe riempito col numero di un bucket
  // solo, e nessuno se ne accorgerebbe.
  assert.match(PANNELLO, /solo il bucket di Immaginia/);
  assert.match(PANNELLO, /sommato a mano/);
});
