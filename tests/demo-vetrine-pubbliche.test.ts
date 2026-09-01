import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

// ─────────────────────────────────────────────────────────────────────────────
// LE VETRINE PUBBLICHE NON MOSTRANO IL PROGETTO DEMO (voce 105)
//
// ── PERCHE' ESISTE ──
// Chiudere `GET /social/design/:id` e `POST /social/use/:id` sembrava bastare:
// sono la porta principale verso uno snapshot pubblico. Non bastava. Una riga
// `public_design` con `projectId = 'demo'` — che oggi non puo' piu' nascere, ma
// puo' **esistere gia'** da prima della voce 105 o da una scrittura a mano —
// continuava a uscire da sei finestre: la galleria, la classifica, il feed di
// chi segui, il profilo pubblico, le raccolte e l'immagine di anteprima per i
// social. Titolo e copertina della demo, serviti al mondo.
//
// ── ⚠️ PERCHE' STATICO E NON DI COMPORTAMENTO ──
// Servirebbe un database con dentro quella riga: qui non c'e', e un test che
// finge il database proverebbe la finta. Quello che si puo' inchiodare senza
// database e' che **ogni lettura pubblica porti il predicato**, e che nessuna
// nuova compaia senza. E' la stessa forma dell'inventario dei sink: la domanda
// non e' «i filtri che ho scritto funzionano», ma «esiste una lettura che
// nessuno ha filtrato».
// ─────────────────────────────────────────────────────────────────────────────

// ⚠️ DEBITO 31/8 — LA LETTURA NORMALIZZA I FINE RIGA, e non è pignoleria:
// su questa macchina `core.autocrlf=true` e ogni checkout fresco mette CRLF
// nei sorgenti. Le ancore qui sotto contengono «\n» scritto a mano: contro un
// file CRLF non trovano più niente — cinque prove rosse che non dipendevano
// né dal codice né dal loro contratto, solo da dove è nato il file. Il
// normalizzare alla porta della prova è il difetto dell'AMBIENTE che si paga
// una volta sola; il predicato vero (che la demo non esca dalle vetrine) non
// cambia e resta inchiodato dal resto del file.
const leggi = (rel: string) =>
  readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), "utf8").replace(
    /\r\n/g,
    "\n",
  );

/**
 * I file che servono al pubblico titolo e copertina di uno snapshot, con il
 * nome di cosa servono: se una lettura qui dentro perde il predicato, quella
 * cosa torna visibile.
 */
const VETRINE: Record<string, string> = {
  "src/app/api/[[...route]]/social.ts": "classifica della settimana, feed di chi segui, «i miei pubblicati»",
  "src/lib/server/social-explore.ts": "la galleria pubblica",
  "src/lib/server/social-profile.ts": "il profilo pubblico di una persona",
  "src/app/api/[[...route]]/social-collections.ts": "le raccolte",
  "src/app/d/[id]/og-image/route.ts": "l'immagine di anteprima per i social",
  "src/app/d/[id]/page.tsx":
    "la pagina pubblica del design: titolo, autore, descrizione e canonical — cioè quello che finisce nei risultati di ricerca e nell'anteprima di un link",
  "src/lib/server/feed-candidati.ts": "il feed ordinato",
};

// ⚠️ SI TOLGONO ANCHE I COMMENTI **SQL**, e non è un dettaglio: dentro una
// query i commenti cominciano con `--`, e il primo che ho scritto per
// spiegare una correzione conteneva la riga di codice che quella correzione
// toglieva. Il gate l'ha letta e ha accusato codice giusto — la trappola dei
// commenti, gia' pagata sette volte qui dentro: un cancello che chiede di
// non spiegare le cose si impara a ignorare.
const senzaCommenti = (s: string) =>
  s
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/^\s*--.*$/gm, "");

test("ogni vetrina pubblica importa il predicato centrale", () => {
  for (const [file, cosa] of Object.entries(VETRINE)) {
    assert.match(
      senzaCommenti(leggi(file)),
      /from "@\/lib\/server\/demo-sql"/,
      `${file} serve ${cosa} ma non importa l'esclusione della demo`,
    );
  }
});

test("⚠️ e nessuna lettura di `public_design` resta senza predicato", () => {
  // Il conto e' per BLOCCO `sql\`…\``: ogni template che nomina la tabella deve
  // nominare anche l'esclusione. Cosi' una vetrina nuova, scritta da chi non sa
  // che la demo esiste, non passa in silenzio.
  const scoperte: string[] = [];
  for (const file of Object.keys(VETRINE)) {
    const src = senzaCommenti(leggi(file));
    for (const blocco of src.match(/sql`[\s\S]*?`/g) ?? []) {
      if (!/FROM\s+"public_design"/i.test(blocco)) continue;
      // ⚠️ SOLO LE LETTURE. `DELETE FROM` e `UPDATE` contengono anch'essi la
      // parola, e pretendere un filtro li' vorrebbe dire impedire di ritirare
      // o correggere una riga — cioe' un cancello che fa danno.
      if (/^\s*sql`\s*(DELETE|UPDATE|INSERT)/i.test(blocco)) continue;
      // I controlli di ESISTENZA e i conteggi non servono titolo ne' copertina:
      // leggono un id o un aggregato, e non finiscono mai davanti a nessuno.
      if (/SELECT\s+(count|COALESCE|DISTINCT)/i.test(blocco)) continue;
      if (/SELECT\s+"id"\s+FROM\s+"public_design"/i.test(blocco)) continue;
      if (/nienteDemo|PUBLIC_DESIGN_SENZA_DEMO/.test(blocco)) continue;
      scoperte.push(`${file}: ${blocco.slice(0, 90).replace(/\s+/g, " ")}…`);
    }
  }
  assert.deepEqual(
    scoperte,
    [],
    "una lettura pubblica di `public_design` senza esclusione della demo",
  );
});

// ── I SEI CONSUMATORI, UNO PER UNO ──────────────────────────────────────────
// L'elenco sopra e' la rete; queste sono le maglie che sappiamo servire
// davvero titolo e copertina. Nominarle una per una fa si' che togliere il
// predicato da UNA sola diventi rosso con il suo nome, invece che con un
// messaggio generico.

const contiene = (file: string, frammento: string) =>
  senzaCommenti(leggi(file)).includes(frammento);

test("classifica della settimana", () => {
  assert.ok(
    contiene("src/app/api/[[...route]]/social.ts", 'WHERE ${nienteDemo("pd")}\n          GROUP BY'),
    "la classifica deve escludere la demo prima del raggruppamento",
  );
});

test("feed di chi segui", () => {
  assert.ok(
    contiene("src/app/api/[[...route]]/social.ts", 'WHERE ${nienteDemo("pd")}\n          ORDER BY pd."publishedAt" DESC'),
    "il feed di chi segui deve escludere la demo",
  );
});

test("«i miei pubblicati»", () => {
  assert.ok(
    contiene("src/app/api/[[...route]]/social.ts", 'WHERE "userId" = ${me} AND ${nienteDemo()}'),
    "l'elenco dei propri pubblicati deve escludere la demo",
  );
});

test("la galleria, che monta un `where` costruito altrove", () => {
  const src = senzaCommenti(leggi("src/lib/server/social-explore.ts"));
  // ⚠️ Qui il predicato NON si infila nel `where`: quello e' composto a pezzi e
  // puo' essere vuoto, quindi bisognerebbe indovinare se scrivere `WHERE` o
  // `AND`. La tabella arriva gia' filtrata.
  assert.equal(
    (src.match(/\$\{PUBLIC_DESIGN_SENZA_DEMO\} pd/g) ?? []).length,
    2,
    "tutte e due le letture della galleria leggono la tabella gia' filtrata",
  );
  assert.ok(!/FROM "public_design" pd\s*\n\s*LEFT JOIN "user"/.test(src),
    "e nessuna delle due e' tornata a leggere la tabella nuda");
});

test("il profilo pubblico", () => {
  assert.ok(
    contiene("src/lib/server/social-profile.ts", 'WHERE "userId" = ${utente.id} AND ${nienteDemo()}'),
    "il profilo pubblico deve escludere la demo",
  );
});

test("le raccolte", () => {
  assert.ok(
    contiene("src/app/api/[[...route]]/social-collections.ts", 'AND ${nienteDemo("pd")}'),
    "le raccolte devono escludere la demo",
  );
});

test("l'immagine di anteprima per i social", () => {
  assert.ok(
    contiene("src/app/d/[id]/og-image/route.ts", 'AND ${nienteDemo()} LIMIT 1'),
    "⚠️ l'anteprima social e' la piu' facile da dimenticare: non passa da nessuna " +
      "pagina, la chiedono i social quando qualcuno incolla un link",
  );
});

test("il feed, filtrato ALLA FONTE", () => {
  const src = senzaCommenti(leggi("src/lib/server/feed-candidati.ts"));
  assert.equal(
    (src.match(/AND \$\{nienteDemo\("pd"\)\}/g) ?? []).length,
    3,
    "⚠️ le DUE sorgenti dei candidati (recenti e storici) piu' la lettura finale: " +
      "filtrare solo a valle avrebbe lasciato la riga dentro il conteggio e " +
      "restituito una pagina piu' corta senza dirlo",
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// I RIFERIMENTI OPACHI: UN id CHE NON DICE A QUALE PROGETTO APPARTIENE
//
// Le vetrine leggono `public_design` e si chiudono con un predicato. Queste
// rotte no: commentano, segnalano, etichettano, mettono in raccolta — e
// maneggiano un id di snapshot o di commento che non dice niente. Ognuna va
// chiusa da sé, e ognuna ha qui la sua riga: togliendone UNA, diventa rosso il
// controllo con il suo nome, non un messaggio generico.
// ─────────────────────────────────────────────────────────────────────────────

const social = () => senzaCommenti(leggi("src/app/api/[[...route]]/social.ts"));
const raccolte = () => senzaCommenti(leggi("src/app/api/[[...route]]/social-collections.ts"));

/** Il pezzo di sorgente che segue un ancoraggio, per guardarci dentro. */
const dopo = (src: string, ancora: string, quanto = 1400) => {
  const i = src.indexOf(ancora);
  assert.ok(i > -1, `ancora non trovata: ${ancora}`);
  return src.slice(i, i + quanto);
};

/**
 * Il corpo di UNA rotta, e non un pezzo a caso di sorgente.
 *
 * -- ATTENZIONE: PERCHE' SERVE, E COME L'HO SCOPERTO --
 * La prima stesura leggeva 1400 caratteri a partire dalla rotta. Sulla
 * cancellazione di un commento -- un gestore di quindici righe -- quella
 * finestra sconfinava nella rotta SUCCESSIVA, che la guardia ce l'ha:
 * togliendo il divieto dalla cancellazione, la prova restava verde perche'
 * vedeva quello del vicino. Trovato con una mutazione, non immaginato.
 * Qui la fetta finisce dove comincia la rotta dopo.
 */
const dentroLaRotta = (src: string, ancora: string) => {
  const i = src.indexOf(ancora);
  assert.ok(i > -1, `rotta non trovata: ${ancora}`);
  const fine = src.indexOf("\napp.", i + 1);
  return src.slice(i, fine > i ? fine : undefined);
};

test("il resolver centrale degli owner esclude la demo", () => {
  const grafo = senzaCommenti(leggi("src/lib/server/social-graph.ts"));
  const corpo = dopo(grafo, "export const publicDesignOwner");
  assert.equal(
    (corpo.match(/AND \$\{nienteDemo\(\)\}/g) ?? []).length,
    2,
    "⚠️ tutte e due le letture (`projectId` e `id`) devono escludere la demo: " +
      "una sola lascia aperta la strada dell'altra",
  );
});

test("le etichette non si scrivono su uno snapshot demo", () => {
  const corpo = dopo(social(), '"/design/:id/tags"');
  assert.match(corpo, /AND \$\{nienteDemo\(\)\}\s*\n\s*RETURNING "id"/);
  assert.match(corpo, /rowsOf\(r\)\.length === 0\) return c\.json\(\{ error: "not-found" \}, 404\)/,
    "e zero righe restano un 404");
});

test("i commenti di uno snapshot demo non si leggono", () => {
  const corpo = dopo(social(), 'app.get(\n  "/comments/:designId"');
  assert.match(corpo, /JOIN "public_design" pd ON pd\."id" = c\."designId"/);
  assert.match(corpo, /AND \$\{nienteDemo\("pd"\)\}/);
});

test("⚠️ commentare: `owner === null` è un RIFIUTO, non un passaggio saltato", () => {
  const corpo = dopo(social(), 'const owner = await publicDesignOwner("id", designId)');
  const rifiuto = corpo.indexOf('if (!owner) return c.json({ error: "not-found" }, 404);');
  assert.ok(rifiuto > -1, "manca il 404 su owner assente");
  const inserimento = corpo.indexOf('INSERT INTO "design_comment"');
  if (inserimento > -1) {
    assert.ok(rifiuto < inserimento, "e arriva PRIMA dell'inserimento del commento");
  }
});

test("cancellare o segnalare un commento su uno snapshot demo", () => {
  const src = social();
  for (const ancora of ['app.delete(\n  "/comment/:commentId"', 'app.post(\n  "/comment/:commentId/report"']) {
    const corpo = dentroLaRotta(src, ancora);
    assert.match(
      corpo,
      /if \(await commentoSuDesignDemo\(commentId\)\) \{\s*\n\s*return c\.json\(\{ error: "not-found" \}, 404\);/,
      `${ancora} deve rifiutare un commento su uno snapshot demo`,
    );
  }
});

// ⚠️ DAL 30/8 LA SCRITTURA È DELEGATA, E LA PROVA SEGUE LA CATENA.
// Le tre INSERT (`social_report`, `ticket`, `ticket_message`) stavano nella
// rotta; il nono split di `social.ts` le ha portate in
// `lib/server/social-segnalazioni.ts`. Cercare qui una INSERT che non c'è più
// avrebbe reso la prova rossa per il motivo sbagliato — ma cancellarla, o
// accontentarsi del solo rifiuto, avrebbe lasciato aperta la strada vera: una
// rotta che chiama il modulo PRIMA di guardare se il design è della demo.
// Quindi si inchiodano DUE cose invece di una: il rifiuto precede la CHIAMATA,
// e la chiamata è l'unica porta — nella rotta non è rimasta nessuna INSERT.
test("segnalare un design demo non apre né segnalazione né ticket", () => {
  const corpo = dopo(social(), 'app.post(\n  "/report"', 2200);
  const rifiuto = corpo.indexOf('designPubblicoEDemo(input.targetId)');
  const scrittura = corpo.indexOf('registraSegnalazione(me, input)');
  assert.ok(rifiuto > -1, "manca il rifiuto sul design demo");
  assert.ok(scrittura > -1, "la rotta non chiama più `registraSegnalazione`: la catena si è rotta");
  assert.ok(rifiuto < scrittura, "⚠️ e precede la scrittura della segnalazione (e quindi del ticket)");
  assert.doesNotMatch(
    corpo,
    /INSERT INTO/,
    "⚠️ la rotta è tornata a scrivere da sé: una seconda porta sfugge al rifiuto",
  );
});

// E la catena regge dall'altro capo: il modulo delegato esiste e scrive davvero
// le tre righe. Senza questa metà, cancellare il modulo renderebbe VERDE la
// prova qui sopra — che è il modo in cui una delega si rompe in silenzio.
test("⚠️ la segnalazione delegata scrive davvero le tre righe", () => {
  const modulo = senzaCommenti(leggi("src/lib/server/social-segnalazioni.ts"));
  for (const tabella of ['"social_report"', '"ticket"', '"ticket_message"']) {
    assert.match(
      modulo,
      new RegExp(`INSERT INTO\\s+${tabella}`),
      `social-segnalazioni.ts non scrive più ${tabella}`,
    );
  }
});

test("«è pubblicato?» non dice sì per una riga legacy della demo", () => {
  const corpo = leggi("src/lib/server/social-stato.ts");
  assert.match(corpo, /AND \$\{nienteDemo\(\)\} LIMIT 1/);
});

test("le raccolte: né la spunta né l'inserimento toccano uno snapshot demo", () => {
  const src = raccolte();
  assert.match(
    dopo(src, 'app.get("/collections"'),
    /LEFT JOIN "public_design" pd/,
    "la spunta «è in questa raccolta?» guarda il design filtrato, non l'item",
  );
  const inserimento = dopo(src, 'const { designId } = c.req.valid("json");');
  const rifiuto = inserimento.indexOf("designPubblicoEDemo(designId)");
  const insert = inserimento.indexOf('INSERT INTO "collection_item"');
  assert.ok(rifiuto > -1, "manca il rifiuto sull'inserimento in raccolta");
  assert.ok(insert > -1);
  assert.ok(rifiuto < insert, "⚠️ e precede l'INSERT: dopo, la riga esiste già");
});

test("⚠️ le raccolte contano i DESIGN, non gli item", () => {
  const src = raccolte();
  const blocco = dopo(src, 'app.get("/collections"', 1200);
  assert.ok(
    !/count\(i\."id"\)/.test(blocco),
    "⚠️ `count(i.\"id\")` conta anche gli item della demo: la raccolta direbbe «1» " +
      "e poi aprirebbe un elenco vuoto — il conteggio rivela quello che l'elenco nasconde",
  );
  assert.match(blocco, /count\(pd\."id"\)::int AS "itemCount"/, "si contano i design rimasti dopo il join");
  assert.match(
    blocco,
    /LEFT JOIN "public_design" pd\s*\n\s*ON pd\."id" = i\."designId" AND \$\{nienteDemo\("pd"\)\}/,
    "e il join lascia fuori la demo, così `pd.\"id\"` è NULL per quelle righe",
  );
  assert.match(blocco, /bool_or\(pd\."id" = \$\{designId\}\)/, "anche la spunta guarda il design filtrato");
});

test("⚠️ la pagina pubblica del design non serve i dati della demo", () => {
  const pagina = senzaCommenti(leggi("src/app/d/[id]/page.tsx"));
  assert.match(
    pagina,
    /WHERE pd\."id" = \$\{id\} AND \$\{nienteDemo\("pd"\)\} LIMIT 1/,
    "⚠️ questa lettura alimenta `generateMetadata`: titolo, autore, descrizione e " +
      "canonical di uno snapshot demo sarebbero finiti nei risultati di ricerca e " +
      "nell'anteprima di ogni link incollato",
  );
});
