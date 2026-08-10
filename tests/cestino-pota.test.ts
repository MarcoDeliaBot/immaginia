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

// ─────────────────────────────────────────────────────────────────────────────
// IL `delete()` A VUOTO DEVE SOLLEVARE (10/8, voce 79)
//
// Trovato preparando la prova a fuoco: `NullStorageProvider.delete()` era un
// `no-op` silenzioso. `potaCestino` conta un file come **tolto** quando quella
// chiamata non solleva, e subito dopo cancella righe, contatori e progetto —
// quindi con lo storage non configurato distruggeva l'unica traccia di un
// oggetto rimasto nel bucket. Non e' un problema del solo ambiente di prova:
// basterebbe una `STORAGE_*` mancante in produzione.
//
// ⚠️ Questa e' una prova di COMPORTAMENTO, non sul testo: chiama davvero il
// provider. Ed e' il tipo di difetto che nessuna prova di testo avrebbe preso,
// perche' il sorgente della potatura era ed e' giusto — era la cosa sotto che
// mentiva.
// ─────────────────────────────────────────────────────────────────────────────
test("con lo storage non configurato, cancellare SOLLEVA invece di fingere", async () => {
  const { getStorage, __resetStorageCache } = await import("@/lib/storage");
  const prima = { ...process.env };
  for (const k of Object.keys(process.env)) if (k.startsWith("STORAGE_")) delete process.env[k];
  __resetStorageCache();
  try {
    const s = getStorage();
    assert.equal(s.isConfigured(), false, "senza variabili il magazzino non e' configurato");
    await assert.rejects(
      () => s.delete("una/chiave/qualsiasi"),
      /non configurato/,
      "cancellare deve sollevare: se riesce, la potatura crede che il file sia sparito",
    );
    // ⚠️ E la controprova: `put()` sollevava gia', ed e' il motivo per cui la
    // differenza si notava solo guardando. Le due devono comportarsi uguale.
    await assert.rejects(() => s.put("k", new Uint8Array(), { contentType: "text/plain" }), /non configurato/);
  } finally {
    process.env = prima;
    __resetStorageCache();
  }
});
