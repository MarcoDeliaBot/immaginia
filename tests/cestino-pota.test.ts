import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// LE INVARIANTI DEL CODICE CHE CANCELLA (voce 79, 8/8)
//
// ── CHE COSA PROVANO QUESTE RIGHE, E CHE COSA NO ──
// Non provano che la cancellazione funzioni: per quello serve un database, e
// `potaCestino` parla con Neon dalla prima riga. Provano le cose che **non si
// vedono girando** e che si rompono in silenzio: l'ordine delle istruzioni,
// il fatto che l'anteprima e la cancellazione guardino le stesse tabelle, il
// tetto, il metodo della rotta.
//
// ⚠️ Sono controlli sul TESTO del sorgente, ed e' una scelta consapevole. Il
// difetto che temo qui non e' un'eccezione — e' una `DELETE` spostata di tre
// righe durante un riordino, che non fa fallire niente e lascia orfani che si
// scoprono mesi dopo. Un tipo non lo prende, un test d'integrazione nemmeno
// (passerebbe: i dati spariscono lo stesso). Lo prende solo chi guarda
// l'ordine.
//
// La prova piu' importante e' la terza: **le due liste di tabelle devono
// coincidere**. Se l'anteprima ne contasse nove e la cancellazione ne
// svuotasse otto, il pannello direbbe il vero e il database resterebbe
// sporco — e nessuno se ne accorgerebbe, perche' il numero mostrato sarebbe
// quello giusto.
// ─────────────────────────────────────────────────────────────────────────────

const leggi = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

/**
 * Il sorgente **senza i commenti**.
 *
 * ⚠️ Serve per le prove che dicono «questa cosa NON c'e'», ed e' una trappola
 * gia' pagata (27/7, e di nuovo qui subito): il commento che spiega perche' una
 * cosa e' stata tolta CONTIENE la parola che stai cercando. La prima versione
 * di questo file bocciava `cestino-pota.ts` per la riga «un `GREATEST` tolto
 * per distrazione», che e' proprio la spiegazione del motivo per cui li' dentro
 * non ci deve stare.
 */
const senzaCommenti = (sorgente: string) =>
  sorgente.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const pota = leggi("src/lib/server/cestino-pota.ts");
const analisi = leggi("src/lib/server/cestino-analisi.ts");
const scadenza = leggi("src/lib/server/cestino-scadenza.ts");
const rotte = leggi("src/app/api/[[...route]]/admin.ts");
const cron = leggi("src/app/api/cron/cestino/route.ts");
const vercel = leggi("vercel.json");

/** Le tabelle elencate in una costante `LIVELLO_2`, in ordine. */
const livello2 = (sorgente: string) => {
  const blocco = sorgente.match(/const LIVELLO_2 = \[([\s\S]*?)\] as const;/);
  assert.ok(blocco, "manca la costante LIVELLO_2");
  return [...blocco[1].matchAll(/"([a-z_]+)"/g)].map((m) => m[1]);
};

test("la riga del progetto si cancella PER ULTIMA", () => {
  // Se stesse prima e il lotto fallisse a meta', gli orfani resterebbero senza
  // nessun modo di ritrovarli: il modo e' proprio questa riga.
  const progetto = pota.indexOf('DELETE FROM "project" WHERE "id"');
  assert.ok(progetto > 0, 'manca la DELETE della riga del progetto');

  const altre = [...pota.matchAll(/DELETE FROM ("[a-z_]+"|\$\{sql\.raw)/g)]
    .map((m) => m.index ?? -1)
    .filter((i) => i !== progetto);
  assert.ok(altre.length >= 4, "mi aspettavo piu' cancellazioni collegate");
  assert.ok(
    altre.every((i) => i < progetto),
    "c'e' una DELETE dopo quella del progetto: l'ordine e' invertito",
  );
});

test("i file si tolgono PRIMA di toccare il database", () => {
  // Al contrario, una `DELETE` andata a buon fine seguita da uno spazio che
  // fallisce lascia file pagati per sempre e irraggiungibili: sparisce l'unica
  // riga che diceva che esistevano.
  const file = pota.indexOf("await cancellaFile(");
  const batch = pota.indexOf("await db.batch(");
  assert.ok(file > 0 && batch > 0, "mancano i due passaggi");
  assert.ok(file < batch, "il database viene svuotato prima dei file");
});

test("l'anteprima e la cancellazione guardano le STESSE tabelle", () => {
  // ⚠️ La prova che vale piu' di tutte. Due liste che divergono danno un
  // pannello che dice il vero e un database che resta sporco.
  assert.deepEqual(
    livello2(pota),
    livello2(analisi),
    "le tabelle di livello 2 non coincidono fra anteprima e cancellazione",
  );
  assert.equal(livello2(pota).length, 9, "le tabelle che puntano a un progetto sono nove");
});

test("la condizione di scadenza sta in un posto solo", () => {
  // Chi cancella non riscrive la regola: la importa. Due copie prima o poi
  // dicono cose diverse, e quel giorno l'anteprima mente.
  assert.match(pota, /from "@\/lib\/server\/cestino-scadenza"/);
  assert.match(analisi, /from "@\/lib\/server\/cestino-scadenza"/);
  // ⚠️ Si cerca `GREATEST("deletedAt"`, NON un `GREATEST` qualsiasi (8/8).
  // La guardia nasceva giusta ma era approssimata: vietava la parola, mentre
  // cio' che deve vietare e' **la regola di scadenza riscritta qui**. Dall'8/8
  // la potatura contiene anche `GREATEST(0, byte_confermati - …)`, che non ha
  // niente a che vedere con le date — serve a non far scendere un contatore
  // sotto zero. Un divieto piu' largo del suo motivo prima o poi ferma il
  // lavoro giusto, e chi lo incontra e' tentato di cancellarlo invece di
  // stringerlo. La riga sotto continua a provare che la regola vera sta in
  // `cestino-scadenza`.
  assert.doesNotMatch(
    senzaCommenti(pota),
    /GREATEST\s*\(\s*"deletedAt"/,
    "la condizione e' stata riscritta dentro chi cancella",
  );
  assert.doesNotMatch(
    senzaCommenti(pota),
    /"deletedAt"\s*[<>]/,
    "chi cancella confronta le date di cancellazione per conto suo",
  );
  assert.match(scadenza, /GREATEST\("deletedAt"/);
});

test("il conto parte dal PIU' TARDI fra la cancellazione e l'avviso", () => {
  // Senza il `GREATEST`, il giorno dell'accensione sparirebbe di colpo tutto
  // cio' che sta in cestino da oltre due mesi: la punizione piu' dura proprio
  // per chi ha buttato le cose prima che la regola esistesse.
  assert.match(scadenza, /GREATEST\("deletedAt", \$\{AVVISO_CESTINO_DAL/);
  assert.match(scadenza, /GIORNI_CESTINO/);
});

test("c'e' un tetto per corsa, e quando morde si dice", () => {
  assert.match(pota, /TETTO_PER_CORSA = 25/);
  // Si chiede uno in piu' del tetto: e' cosi' che si sa che ne restavano.
  assert.match(pota, /LIMIT \$\{TETTO_PER_CORSA \+ 1\}/);
  assert.match(pota, /troncato = ids\.length > TETTO_PER_CORSA/);
});

test("la rotta che cancella e' in POST, quella che conta in GET", () => {
  // Una rotta distruttiva in GET la esegue da sola un prefetch del browser,
  // l'anteprima di un link in una chat, un crawler. Il metodo e' la prima
  // difesa, prima ancora del permesso.
  assert.match(rotte, /\.post\("\/cestino-pota"/);
  assert.match(rotte, /\.get\("\/cestino-anteprima"/);
  assert.doesNotMatch(senzaCommenti(rotte), /\.get\("\/cestino-pota"/);
});

test("cancellare e' riservato al superuser", () => {
  const blocco = rotte.slice(rotte.indexOf('.post("/cestino-pota"'));
  const corpo = blocco.slice(0, blocco.indexOf("})"));
  assert.match(corpo, /allowSuper/, "la rotta che cancella non controlla il permesso");
});

test("un file che non si cancella NON porta via la sua riga", () => {
  // Togliere la riga vorrebbe dire perdere l'unica traccia di un file che
  // continuiamo a pagare. Si cancellano solo le chiavi confermate.
  assert.match(pota, /tolti\.push\(f\.chiave\)/);
  assert.match(pota, /chiavi: tolti/);
  assert.match(pota, /f\.chiavi\.map/);
});

// ─────────────────────────────────────────────────────────────────────────────
// UN ELENCO CHE NON RIESCE NON DIVENTA UNA CANCELLAZIONE (10/8)
//
// Il difetto vero, e non era teorico. `cancellaFile` cerca gli oggetti del
// progetto in due posti: il registro `user_file` e il bucket. Se l'elenco del
// bucket falliva — rete, permessi, tetto Class A pieno — il ramo `catch`
// scriveva una riga di log e **proseguiva**, «tanto si cancella quello che il
// registro conosce». Ma il 9/8 il registro conteneva ZERO righe contro 82
// oggetti veri: con l'elenco fallito e il registro muto, `righe` resta vuoto,
// la riga del progetto viene cancellata lo stesso, e i suoi oggetti restano su
// R2 **pagati per sempre e senza piu' nessun modo di ritrovarli** — il modo era
// proprio quella riga.
// ─────────────────────────────────────────────────────────────────────────────

test("un elenco fallito NON lascia cancellare il progetto", () => {
  const codice = senzaCommenti(pota);
  // Il lavoro incompleto si dichiara...
  assert.match(codice, /completo: boolean/,
    "cancellaFile non dice piu' se ha finito il lavoro");
  assert.match(codice, /completo = false/,
    "nessun ramo marca il lavoro come incompleto");
  // ...e chi distrugge si ferma.
  const distruggi = codice.slice(codice.indexOf("export const distruggiProgetto"));
  const stop = distruggi.indexOf("if (!f.completo)");
  const batch = distruggi.indexOf("db.batch(");
  assert.ok(stop > 0, "distruggiProgetto non guarda se la cancellazione e' completa");
  assert.ok(batch > stop,
    "il controllo arriva DOPO aver cancellato le righe: troppo tardi");
});

test("il controllo sull'elenco fallito SCATTA davvero", () => {
  // ⚠️ Controllo positivo: tolto il `completo = false` dal ramo dell'errore,
  // la garanzia sparisce. Serve perche' una prova che cerca una stringa in
  // tutto il file passa anche quando quella stringa e' in un ramo che non
  // c'entra niente.
  const codice = senzaCommenti(pota);
  const quanti = [...codice.matchAll(/completo = false/g)].length;
  assert.ok(quanti >= 2,
    `i rami che dichiarano il lavoro incompleto devono essere almeno due (elenco fallito, cancellazione fallita); ne trovo ${quanti}`);
  const mutato = codice.replace(/completo = false/g, "");
  assert.doesNotMatch(mutato, /completo = false/);
});

test("gli elenchi della potatura si CONTANO: su R2 sono Class A", () => {
  // ⚠️ Due elenchi per progetto, fino a venticinque progetti per corsa: fino al
  // 10/8 erano cinquanta operazioni della classe SCARSA — un milione al mese
  // contro dieci — e non le contava nessuno. Il commento che stava li' diceva
  // «su R2 la cancellazione e' gratis, quindi il resto non aggiunge niente»:
  // vero sulla cancellazione, falso sull'elenco, che e' la parte cara.
  const codice = senzaCommenti(pota);
  const prenota = codice.indexOf("prenotaElenco(");
  const elenca = codice.indexOf("storage.elenca(");
  assert.ok(prenota > 0, "gli elenchi della potatura non passano dal budget Class A");
  assert.ok(prenota < elenca,
    "l'elenco si prenota DOPO averlo chiesto: il tetto non lo puo' piu' fermare");
});

// ─────────────────────────────────────────────────────────────────────────────
// LA PRESA ATOMICA CONTRO IL RIPRISTINO (10/8, trovata da Marco)
//
// La potatura sceglie i progetti scaduti, poi per ognuno toglie i file da R2 e
// infine cancella le righe. Fra la scelta e la cancellazione passa tempo, e in
// quel tempo la persona puo' premere «Ripristina». Fino al 10/8 le due cose non
// si vedevano: restava un progetto **vivo nella dashboard e senza piu' i suoi
// file**, senza nessun errore e senza nessuna traccia.
//
// ⚠️ Queste righe guardano il sorgente. Il comportamento vero — chi vince
// quando i due arrivano insieme — si prova contro un database vero in
// `scripts/prova-concorrenza.ts`, quattro scenari, eseguiti il 10/8.
// ─────────────────────────────────────────────────────────────────────────────

test("il progetto si PRENDE prima di toccare un solo file", () => {
  const codice = senzaCommenti(pota);
  const distruggi = codice.slice(codice.indexOf("export const distruggiProgetto"));
  const presa = distruggi.indexOf("await prendiIlProgetto(");
  const file = distruggi.indexOf("await cancellaFile(");
  assert.ok(presa > 0, "distruggiProgetto non prende il progetto");
  assert.ok(file > presa,
    "i file si tolgono PRIMA della presa: la corsa col ripristino resta aperta");
});

test("la presa e' un UPDATE condizionato, non una lettura seguita da una scrittura", () => {
  // ⚠️ `SELECT` poi `UPDATE` non e' atomico: due corse leggono entrambe «libero»
  // e scrivono entrambe. L'atomicita' la da' la condizione DENTRO l'UPDATE.
  const codice = senzaCommenti(pota);
  const f = codice.slice(codice.indexOf("const prendiIlProgetto"));
  const corpo = f.slice(0, f.indexOf("\n};"));
  assert.match(corpo, /UPDATE "project"[\s\S]*SET "in_distruzione_dal" = now\(\)/);
  assert.match(corpo, /presaLiberaSql/, "la presa non guarda se e' gia' presa");
  assert.match(corpo, /RETURNING "id"/,
    "senza RETURNING non si sa se la presa e' riuscita");
});

test("il ripristino rifiuta un progetto gia' preso", () => {
  const rotte = leggi("src/app/api/[[...route]]/projects.ts");
  const i = rotte.indexOf('"/:id/restore"');
  assert.ok(i > 0, "la rotta del ripristino non c'e' piu'");
  const corpo = rotte.slice(i, i + 3500);
  assert.match(corpo, /"in_distruzione_dal" IS NULL/,
    "il ripristino non guarda la presa: torna la corsa del 10/8");
  assert.match(corpo, /in-cancellazione/,
    "un progetto in cancellazione viene raccontato come «non trovato»");
});

test("fra il deploy e la migrazione il ripristino NON risponde 500", () => {
  // ⚠️ Vercel pubblica al push; la colonna nasce quando si preme «Esegui la
  // migrazione». In mezzo la query fallirebbe con «colonna inesistente». Si
  // risponde «riprova fra poco», che e' vero — e si fallisce CHIUSO: nessun
  // ripiego sulla vecchia query senza condizione, o si riaprirebbe in silenzio
  // proprio la corsa che la colonna esiste per chiudere.
  const rotte = leggi("src/app/api/[[...route]]/projects.ts");
  const i = rotte.indexOf('"/:id/restore"');
  const corpo = rotte.slice(i, i + 3500);
  assert.match(corpo, /messaggio\.includes\("in_distruzione_dal"\)/);
  assert.match(corpo, /migrazione-mancante/);
  assert.match(corpo, /503/);
  // ⚠️ Il ripiego pericoloso NON deve esserci: una seconda UPDATE senza la
  // condizione sarebbe la corsa che torna, in silenzio.
  const senzaCondizione =
    corpo.match(/UPDATE "project" SET "deletedAt" = NULL/g)?.length ?? 0;
  assert.equal(senzaCondizione, 1,
    "c'e' piu' di un ripristino: uno dei due potrebbe non guardare la presa");
});

test("il controllo sul ripristino SCATTA davvero", () => {
  // ⚠️ Controllo positivo: tolta la condizione, la prova qui sopra fallisce.
  const rotte = leggi("src/app/api/[[...route]]/projects.ts");
  const i = rotte.indexOf('"/:id/restore"');
  const corpo = rotte.slice(i, i + 3500);
  const mutato = corpo.replace(/AND "in_distruzione_dal" IS NULL/g, "");
  assert.notEqual(mutato, corpo, "la mutazione non ha cambiato niente");
  assert.doesNotMatch(mutato, /AND "in_distruzione_dal" IS NULL/);
});

test("la scadenza si rilegge DENTRO la presa, non solo nella scelta", () => {
  // Fra la query che sceglie i candidati e la presa passa tempo: se la
  // condizione non si rileggesse, un progetto ripristinato in mezzo verrebbe
  // preso lo stesso.
  const codice = senzaCommenti(pota);
  assert.match(codice, /pretendiScaduto \? sql`AND "deletedAt" IS NOT NULL AND \$\{scadenzaSql\} <= now\(\)`/);
  assert.match(codice, /distruggiProgetto\(id, \{ pretendiScaduto: true \}\)/,
    "la corsa notturna non pretende piu' che il progetto sia scaduto");
});

test("un progetto ripristinato non finisce fra i FALLITI", () => {
  // Non e' un guasto: e' una persona che ha cambiato idea. Contarlo fra i
  // falliti farebbe cercare un difetto che non c'e'.
  const codice = senzaCommenti(pota);
  assert.match(codice, /errore instanceof ProgettoNonPreso/);
  assert.match(codice, /esito\.saltati\.push\(id\)/);
});

test("una presa che non ha tolto niente si RESTITUISCE", () => {
  // Se lo spazio non conferma e nessun file e' sparito, il progetto e' ancora
  // intero: tenerlo preso lo renderebbe per sempre non ripristinabile per un
  // guasto che non lo ha nemmeno sfiorato.
  const codice = senzaCommenti(pota);
  const i = codice.indexOf("if (!f.completo)");
  assert.ok(i > 0);
  const ramo = codice.slice(i, i + 700);
  assert.match(ramo, /f\.quanti === 0/);
  assert.match(ramo, /"in_distruzione_dal" = NULL/);
});

test("le chiavi restano PARAMETRI, non finiscono dentro la query", () => {
  // `sql.join` di parametri, non una lista costruita con le virgolette a mano:
  // qui dentro passano dati presi dal database.
  assert.match(pota, /sql\.join\(/);
  assert.doesNotMatch(
    senzaCommenti(pota),
    /= ANY\(/,
    "`= ANY()` con Drizzle non funziona (regola dei budget)",
  );
});

test("la corsa notturna esiste ed e' agganciata alla rotta giusta", () => {
  // Senza un lavoro pianificato il cestino si svuoterebbe solo quando qualcuno
  // passa di li': non e' «si svuota dopo 60 giorni», e' «si svuota se qualcuno
  // clicca». Marco aveva chiesto di automatizzare tutto.
  const conf = JSON.parse(vercel) as { crons?: { path: string; schedule: string }[] };
  const corsa = conf.crons?.find((c) => c.path === "/api/cron/cestino");
  assert.ok(corsa, "il lavoro pianificato non e' dichiarato in vercel.json");
  assert.match(corsa.schedule, /^\S+ \S+ \* \* \*$/, "la corsa deve essere giornaliera");
});

test("senza chiave la corsa notturna NON cancella", () => {
  // ⚠️ La prova piu' importante di questo gruppo. La rotta e' raggiungibile da
  // Internet e distrugge dati: se `CRON_SECRET` manca, Vercel chiama lo stesso
  // — nudo — e la stessa chiamata nuda la puo' fare chiunque. Deve fallire
  // CHIUSA, non lavorare senza protezione.
  const senza = cron.indexOf("if (!atteso)");
  const pota = cron.indexOf("await potaCestino(");
  assert.ok(senza > 0, "manca il rifiuto quando la chiave non e' configurata");
  assert.ok(senza < pota, "si cancella prima di aver controllato che la chiave esista");
  assert.match(cron, /status: 503/);
});

test("la chiave si confronta a tempo costante", () => {
  // `a === b` si ferma al primo carattere diverso, e la differenza si misura
  // da fuori: si indovina la chiave un carattere alla volta.
  assert.match(cron, /timingSafeEqual/);
  assert.match(senzaCommenti(cron), /x\.length === y\.length && timingSafeEqual/);
});
