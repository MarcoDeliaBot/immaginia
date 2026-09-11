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
  // ⚠️ La finestra e' larga 1200 e non 500 (10/8): il ramo del rifiuto adesso
  // distingue due motivi, ed e' piu' lungo. Una finestra troppo stretta non
  // trova piu' l'asserzione e fallisce senza che ci sia un difetto.
  const i = THUMB.indexOf("await prenotaLettura");
  const pezzo = THUMB.slice(i, i + 1200);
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

// ─────────────────────────────────────────────────────────────────────────────
// «IL TETTO E' PIENO» E «IL CONTATORE NON RISPONDE» SONO DUE COSE (10/8)
//
// Ogni lettura da R2 pretende una **scrittura riuscita** su Postgres: contare
// una lettura vuol dire scriverla. Quindi con Neon lento, in manutenzione o a
// corto di connessioni, ogni immagine non ancora in cache smetteva di essere
// servita — non per un problema di R2, ma perche' il CONTATORE non riusciva a
// scrivere. E i chiamanti raccoglievano tutto in un `catch` cieco che
// annunciava «il tetto di lettura e' stato raggiunto»: un guasto del database
// raccontato come un problema di budget, cioe' chi fosse andato a cercarlo
// avrebbe guardato dalla parte sbagliata.
// ─────────────────────────────────────────────────────────────────────────────

const corpoPrenotaLettura = () =>
  GUARDIA.slice(GUARDIA.indexOf("export const prenotaLettura"));

test("un database muto non viene scambiato per un tetto pieno", () => {
  const corpo = senzaCommenti(corpoPrenotaLettura());
  assert.match(corpo, /catch \(errore\)/,
    "l'errore del database esce ancora grezzo dal contatore");
  assert.match(corpo, /"contatore-irraggiungibile"/,
    "i due motivi non si distinguono");
  // ⚠️ E le due pause sono diverse: un tetto pieno dura fino al giorno 16, un
  // singhiozzo di Neon dura secondi. Tenere chiuso un minuto per un guasto di
  // due secondi trasforma un inciampo in un blackout.
  assert.match(corpo, /PAUSA_QUANDO_MUTO/);
  assert.match(GUARDIA, /const PAUSA_QUANDO_MUTO = 2_000;/);
  assert.match(GUARDIA, /const PAUSA_QUANDO_PIENO = 60_000;/);
});

test("le due rotte delle immagini dicono motivi diversi", () => {
  const FILES = leggi("../src/app/api/files/[...chiave]/route.ts");
  for (const [nome, sorgente] of [["files", FILES], ["thumb", THUMB]] as const) {
    assert.match(sorgente, /contatore-irraggiungibile|counter-unreachable/,
      `la rotta ${nome} non distingue il contatore muto dal tetto pieno`);
    // ⚠️ Il `catch` deve LEGGERE il motivo, non ignorarlo: un `catch {}` senza
    // parametro e' esattamente il difetto che si sta chiudendo.
    const i = sorgente.indexOf("await prenotaLettura");
    const pezzo = sorgente.slice(i, i + 1200);
    assert.match(pezzo, /catch \(errore\)/,
      `la rotta ${nome} raccoglie ancora l'errore senza guardarlo`);
    assert.match(pezzo, /errore instanceof StorageBloccato/,
      `la rotta ${nome} non riconosce il tipo dell'errore`);
  }
});

test("la scorta d'emergenza e' PREPAGATA, quindi non genera addebiti", () => {
  // ⚠️ E' la ragione per cui e' ammissibile. Le operazioni del blocco vengono
  // contate su Postgres PRIMA di essere spese: tenerne da parte una fetta non
  // aggiunge un solo addebito, sposta soltanto il momento in cui si spendono.
  // Se invece si servisse senza poter contare, si spenderebbero operazioni che
  // nessuno sorveglia — ed e' esattamente cio' che questo tetto esiste per
  // impedire.
  const corpo = senzaCommenti(corpoPrenotaLettura());
  const update = corpo.indexOf('class_b_periodo" + ${quante}');
  const riempi = corpo.indexOf("scortaEmergenza += perLaScorta");
  assert.ok(update > 0 && riempi > update,
    "la scorta si riempie prima di essere prenotata: sarebbero operazioni non contate");
  // La scorta si spende SOLO nel ramo del database muto.
  const spesa = [...corpo.matchAll(/scortaEmergenza -= 1;/g)];
  assert.equal(spesa.length, 1, "la scorta si spende in piu' di un posto");
  const primaDellaSpesa = corpo.slice(Math.max(0, (spesa[0].index ?? 0) - 400), spesa[0].index);
  assert.match(primaDellaSpesa, /catch \(errore\)/,
    "la scorta si spende fuori dal ramo del database irraggiungibile");
  // Ed e' limitata: un numero che cresce senza freno non e' una scorta.
  assert.match(GUARDIA, /const SCORTA_MASSIMA = \d+;/);
});

test("la scorta si azzera al cambio di periodo, come il blocco", () => {
  // ⚠️ E' stata contata dentro un ciclo di fatturazione: spenderla nel
  // successivo vorrebbe dire spendere operazioni prese da un conto chiuso.
  const corpo = corpoPrenotaLettura();
  const cambio = corpo.indexOf("periodoDelLotto !== ora");
  const azzera = corpo.indexOf("scortaEmergenza = 0;", cambio);
  const fine = corpo.indexOf("periodoDelLotto = ora;", cambio);
  assert.ok(cambio > 0 && azzera > cambio && azzera < fine,
    "la scorta sopravvive al cambio di periodo");
});

test("la pausa si ricorda PERCHE' e' in pausa", () => {
  // ⚠️ IL DIFETTO DENTRO LA CORREZIONE (10/8, secondo giro). Il ritorno
  // anticipato della pausa lanciava sempre `classB`, cioe' «il tetto e' pieno»
  // — anche quando la pausa l'aveva armata il ramo del database muto. Quindi
  // distinguere i due motivi funzionava per la PRIMA richiesta e tutte quelle
  // dopo tornavano a raccontare la bugia: con Neon in manutenzione mezzo minuto
  // e una pagina da ventiquattro miniature, quasi tutte avrebbero detto «tetto
  // raggiunto».
  const corpo = senzaCommenti(corpoPrenotaLettura());
  const pausa = corpo.indexOf("Date.now() < inutileRiprovarePrimaDi");
  assert.ok(pausa > 0, "il freno anti-martellamento e' sparito");
  const ramo = corpo.slice(pausa, pausa + 400);
  assert.match(ramo, /motivoDellaPausa/,
    "la pausa rilancia sempre lo stesso motivo, qualunque sia la causa");
  assert.doesNotMatch(ramo, /StorageBloccato\(\s*"classB"/,
    "il motivo e' di nuovo scritto a mano dentro la pausa");
  // I due rami che armano la pausa devono scrivere motivi DIVERSI.
  assert.match(corpo, /PAUSA_QUANDO_MUTO;\s*\n\s*motivoDellaPausa = "contatore-irraggiungibile";/);
  assert.match(corpo, /PAUSA_QUANDO_PIENO;\s*\n\s*motivoDellaPausa = "classB";/);
});

test("un magazzino NON CONFIGURATO non dichiara cancellato niente", () => {
  // ⚠️ Il magazzino finto ha un `delete()` che non fa niente **e riesce**.
  // Quindi ogni chiave finiva fra quelle «tolte», il lavoro si dichiarava
  // completo, e sparivano le righe di `user_file` e i byte dai contatori
  // mentre gli oggetti erano ancora su R2. Basta che UNA delle cinque
  // variabili `STORAGE_*` si svuoti su Vercel — successo il 28/7 — perche' la
  // potatura cominci a produrre orfani.
  const NULLO = leggi("../src/lib/storage/index.ts");
  assert.match(NULLO, /async delete\(\): Promise<void> \{\s*\n?\s*\/\* no-op \*\//,
    "il magazzino finto e' cambiato: rileggere questa prova");

  const codice = senzaCommenti(POTA);
  assert.match(codice, /let completo = storage\.isConfigured\(\);/,
    "senza magazzino la potatura si dichiara di nuovo completa");

  const GEN = senzaCommenti(leggi("../src/lib/server/immagini-generate.ts"));
  const d = GEN.indexOf("const distruggi = async");
  assert.ok(d > 0, "non trovo distruggi");
  const corpoDistruggi = GEN.slice(d, GEN.indexOf("\n};", d));
  // ⚠️ Non `return` ma `throw`: uscire in silenzio lasciava il chiamante
  // convinto di aver cancellato, ed e' il difetto di stanotte.
  const guardia = corpoDistruggi.indexOf(
    'if (!storage.isConfigured()) throw new SpazioNonHaCancellato("non-configurato");',
  );
  const cancella = corpoDistruggi.indexOf("DELETE FROM \"immagine_generata\"");
  assert.ok(guardia > 0, "l'immagine generata cancella la riga anche senza magazzino");
  assert.ok(cancella > guardia, "la guardia arriva dopo la cancellazione della riga");
});

test("cancellare un'immagine generata NON puo' rispondere «fatto» a vuoto", () => {
  // ⚠️ IL DIFETTO (10/8, secondo giro). `distruggi` usciva in silenzio quando
  // lo spazio non era configurato, e `cancellaImmagineGenerata` aveva un
  // `catch` che appiattiva tutto su `false`. Sommato al `delete()` del
  // magazzino finto — che non fa niente e RIESCE — la rotta rispondeva
  // `{ok: true}` mentre il file era ancora nel bucket e la riga pure.
  const GEN = senzaCommenti(leggi("../src/lib/server/immagini-generate.ts"));
  // Tre esiti, non due: «non e' tua» e «non ce l'ho fatta» sono cose diverse.
  assert.match(GEN, /"fatto" \| "non-e-tua" \| "spazio-non-ha-cancellato"/,
    "gli esiti sono tornati a essere due, e uno dei due mente");
  assert.match(GEN, /throw new SpazioNonHaCancellato\("non-configurato"\)/,
    "senza spazio configurato si esce ancora in silenzio");
  assert.match(GEN, /throw new SpazioNonHaCancellato\("rifiutato"/,
    "una cancellazione rifiutata dallo spazio non viene piu' segnalata");
  // ⚠️ E il `catch` generico che inghiottiva tutto NON deve tornare: prendeva
  // anche l'errore del database e lo raccontava come «non e' tua».
  const f = GEN.slice(GEN.indexOf("export const cancellaImmagineGenerata"));
  const corpo = f.slice(0, f.indexOf("\n};"));
  assert.doesNotMatch(corpo, /catch \{/,
    "e' tornato un catch cieco: inghiotte anche i guasti veri");
  assert.match(corpo, /errore instanceof SpazioNonHaCancellato/);

  // ── VOCE 135 (lettera 227): IL PERCORSO DEL CLIENTE NON DISTRUGGE PIÙ ──
  // La DELETE ora è una RIMOZIONE (rimuoviDallaRaccolta): due esiti, 200 e
  // 404 — niente 503, perché lo spazio non è più nel percorso del cliente.
  // `cancellaImmagineGenerata` e `distruggi` restano nel MODULO (potatura,
  // spurgo dell'archivio in tranche 2), e i loro tre esiti restano provati
  // qui sopra: è la storia che non deve ripetersi, non il codice da buttare.
  const AI = senzaCommenti(leggi("../src/app/api/[[...route]]/ai.ts"));
  const inizioRotta = AI.indexOf('"/immagini/:chiave{.+}"');
  assert.ok(inizioRotta > 0, "la rotta della raccolta non c'è più");
  const rotta = AI.slice(inizioRotta, AI.indexOf(".post(", inizioRotta));
  assert.match(rotta, /rimuoviDallaRaccolta/, "la DELETE non è una rimozione");
  assert.doesNotMatch(rotta, /cancellaImmagineGenerata/, "il cliente cancella ancora");
  assert.doesNotMatch(rotta, /distruggi/, "il cliente distrugge ancora");
  assert.doesNotMatch(rotta, /storage\.delete/, "il percorso del cliente tocca il bucket");
});

test("il contatore muto NON diventa un bollino verde nella sonda", () => {
  // ⚠️ La sonda trasforma ogni rifiuto del tetto in un verde con la dicitura
  // «sospesa», ed e' giusto per le scritture chiuse e per un tetto pieno: sono
  // decisioni. Ma «il database non risponde» non e' una decisione, e farlo
  // passare di li' mostrerebbe un verde mentre Postgres e' giu' — cioe' un
  // controllo di salute che nasconde il guasto piu' grosso che possa esserci.
  const codice = senzaCommenti(SALUTE);
  assert.match(codice, /bloccato\.motivo !== "contatore-irraggiungibile"/,
    "un database irraggiungibile viene ancora dichiarato «sospesa, tutto bene»");
  const mutato = codice.replace(/&&\s*\n?\s*bloccato\.motivo !== "contatore-irraggiungibile"\s*\n?/, "");
  assert.notEqual(mutato, codice, "la mutazione non ha cambiato niente");
  assert.doesNotMatch(mutato, /contatore-irraggiungibile/);
});
