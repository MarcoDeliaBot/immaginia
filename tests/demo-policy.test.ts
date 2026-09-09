import assert from "node:assert/strict";
import { Hono } from "hono";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { guardiaProgettoDemo } from "../src/lib/server/demo-guard";
import {
  AZIONI_VIETATE_IN_DEMO,
  ID_PROGETTO_DEMO,
  campoDaGuardareNelCorpo,
  corpoNominaLaDemo,
  eProgettoDemo,
  scritturaSulProgettoDemo,
} from "../src/lib/demo";
import {
  attivaBloccoDemo,
  azzeraBloccoDemo,
  bloccaInDemo,
  inDemo,
} from "../src/features/editor/utils/demo-blocco";

// ─────────────────────────────────────────────────────────────────────────────
// LA POLICY DELLA DEMO, PROVATA SENZA BROWSER (voce 105)
//
// ── ⚠️ IL TEST CHE CONTA DI PIÙ È QUELLO DEI PASSAGGI CONSENTITI ──
// La prima stesura della guardia rifiutava `demo` in QUALUNQUE segmento sotto
// `/api`. Era verde su tutto quello che doveva bloccare — e avrebbe risposto
// 403 a una bacheca, un kit di marchio, una cartella, un planner, uno stile di
// planner, un ticket e una voce di roadmap che una persona vera avesse
// chiamato «demo». Nessuna prova sui divieti l'avrebbe mai visto: per vederlo
// bisogna provare quello che deve PASSARE. Quelle sette righe sono qui per
// questo, e sono la parte di questo file che non va tolta mai.
// ─────────────────────────────────────────────────────────────────────────────

// ── COSA DEVE PASSARE ───────────────────────────────────────────────────────

test("le rotte che NON parlano di progetti passano, anche con id «demo»", () => {
  // ⚠️ Sono id scritti da persone: `demo` è un nome che qualcuno si sceglie.
  const passano = [
    ["POST", "/api/boards/demo"],
    ["PATCH", "/api/brand/demo"],
    ["DELETE", "/api/folders/demo"],
    ["PATCH", "/api/planners/demo"],
    ["DELETE", "/api/planner-styles/demo"],
    ["POST", "/api/tickets/demo"],
    ["POST", "/api/roadmap/demo/voto"],
  ] as const;
  for (const [metodo, percorso] of passano) {
    assert.equal(
      scritturaSulProgettoDemo(metodo, percorso),
      false,
      `${metodo} ${percorso} non riguarda un progetto: deve passare`,
    );
  }
});
test("le letture passano sempre: il rifiuto lo dà già la rotta", () => {
  assert.equal(scritturaSulProgettoDemo("GET", "/api/projects/demo"), false);
  assert.equal(scritturaSulProgettoDemo("HEAD", "/api/projects/demo"), false);
});
test("un id che somiglia a «demo» non è «demo»", () => {
  for (const id of ["demografia", "demo2", "ademo", "Demo", "demo-2"]) {
    assert.equal(
      scritturaSulProgettoDemo("PATCH", `/api/projects/${id}`),
      false,
      `${id} è un progetto vero e diverso: deve passare`,
    );
  }
});
// ── COSA DEVE FERMARSI ──────────────────────────────────────────────────────

test("le scritture sul progetto demo si fermano, in tutte le posizioni vere", () => {
  const bloccate = [
    ["PATCH", "/api/projects/demo"],
    ["DELETE", "/api/projects/demo"],
    ["POST", "/api/projects/demo/trash"],
    ["POST", "/api/projects/demo/duplicate"],
    ["POST", "/api/projects/demo/restore"],
    // ⚠️ ROTTE E METODI LETTI DAL SORGENTE, non immaginati. Una stesura
    // precedente provava `POST /api/collaboration/projects/demo/comments`:
    // quella rotta **non esiste** — i commenti si creano altrove e qui c'è
    // solo `PATCH .../comments/:id`. Un test verde su una richiesta che
    // nessuno può fare è copertura finta.
    ["POST", "/api/collaboration/projects/demo/links"],
    ["DELETE", "/api/collaboration/projects/demo/links/lnk_1"],
    ["PATCH", "/api/collaboration/projects/demo/comments/cmt_1"],
    ["POST", "/api/collaboration/projects/demo/versions/v3/restore"],
    // Voce 41: le due scritture che danno un nome a una versione. La lettura
    // `.../content` NON sta qui: guardare non e' scrivere, e sta fra i passaggi
    // consentiti piu' sotto.
    ["POST", "/api/collaboration/projects/demo/versions"],
    ["PATCH", "/api/collaboration/projects/demo/versions/v3"],
    ["POST", "/api/social/publish/demo"],
    ["DELETE", "/api/social/publish/demo"],
    ["POST", "/api/social/like/demo"],
    ["DELETE", "/api/social/like/demo"],
    ["POST", "/api/quality/demo"],
  ] as const;
  for (const [metodo, percorso] of bloccate) {
    assert.equal(
      scritturaSulProgettoDemo(metodo, percorso),
      true,
      `${metodo} ${percorso} scrive sul progetto demo: deve fermarsi`,
    );
  }
});
test("«%64emo» è «demo», e non passa dalla porta di servizio", () => {
  assert.equal(scritturaSulProgettoDemo("PATCH", "/api/projects/%64emo"), true);
  assert.equal(
    scritturaSulProgettoDemo("POST", "/api/social/publish/%64%65%6d%6f"),
    true,
  );
});
test("un escape monco non fa cadere la guardia", () => {
  // ⚠️ `decodeURIComponent("%")` SOLLEVA. Senza il `try` dentro la guardia
  // questo non sarebbe un rifiuto: sarebbe un 500 su una rotta qualunque,
  // cioè un modo di spegnere il server scrivendo un indirizzo storto.
  for (const storto of ["/api/projects/%", "/api/projects/%z", "/api/projects/%E0%"]) {
    assert.doesNotThrow(() => scritturaSulProgettoDemo("PATCH", storto));
    assert.equal(scritturaSulProgettoDemo("PATCH", storto), false);
  }
});
test("l'id nel CORPO si guarda per rotta esatta e per campo", () => {
  // ⚠️ ROTTE ITALIANE: le bacheche hanno `/carte`, non `/cards`. Una matrice
  // scritta a memoria le mancava tutte e restava verde.
  assert.equal(campoDaGuardareNelCorpo("POST", "/api/notes"), "projectId");
  assert.equal(campoDaGuardareNelCorpo("POST", "/api/boards/b1/carte"), "projectId");
  assert.equal(
    campoDaGuardareNelCorpo("PATCH", "/api/boards/b1/carte/c9/corpo"),
    "projectId",
  );
  // Qui il campo è un MODELLO, e va guardato lo stesso: la rotta lo COPIA.
  assert.equal(
    campoDaGuardareNelCorpo("POST", "/api/projects/from-template"),
    "templateId",
  );
});
test("⚠️ e le rotte vicine NON vengono guardate affatto", () => {
  // ⚠️ IL DIFETTO VERO DELLA PRIMA STESURA, scritto per com'era.
  // Non guardava «qualunque campo»: leggeva `body.projectId` — quello e basta —
  // ma lo faceva su **qualunque percorso** che cominciasse per `/api/notes` o
  // `/api/boards`. Quindi bastava che un client mandasse un `projectId` di
  // troppo su una rotta dove quel campo non significa niente — creare una
  // bacheca, rinominarla, correggere il testo di una nota — per prendersi un
  // 403 su dati veri.
  // (Una versione precedente di questo commento raccontava di una «bacheca
  // intitolata demo»: era falsa, il titolo non è mai stato guardato. Una prova
  // che spiega male il difetto che copre insegna a cercarlo nel posto
  // sbagliato.)
  for (const [metodo, percorso] of [
    ["POST", "/api/boards"],
    ["PATCH", "/api/boards/b1"],
    ["PATCH", "/api/notes/n1"],
    ["GET", "/api/notes"],
    ["POST", "/api/images"],
    ["POST", "/api/boards/b1/colonne"],
  ] as const) {
    assert.equal(
      campoDaGuardareNelCorpo(metodo, percorso),
      null,
      `${metodo} ${percorso} non porta un id di progetto nel corpo: niente lettura`,
    );
  }
});
test("il campo si confronta per valore, non per presenza della parola", () => {
  assert.equal(corpoNominaLaDemo({ projectId: "demo", text: "ciao" }, "projectId"), true);
  assert.equal(corpoNominaLaDemo({ templateId: "demo" }, "templateId"), true);
  assert.equal(corpoNominaLaDemo({ projectId: "vero" }, "projectId"), false);
  // ⚠️ La parola non è il riferimento: una scheda intitolata «demo» passa.
  assert.equal(corpoNominaLaDemo({ projectId: "vero", titolo: "demo" }, "projectId"), false);
  assert.equal(corpoNominaLaDemo({ templateId: "vero", nome: "demo" }, "templateId"), false);
  assert.equal(corpoNominaLaDemo(null, "projectId"), false);
  assert.equal(corpoNominaLaDemo("demo", "projectId"), false);
});
// ── L'INTERRUTTORE DEL BROWSER ──────────────────────────────────────────────

test("spento, non blocca niente e non avvisa nessuno", () => {
  azzeraBloccoDemo();
  assert.equal(inDemo(), false);
  assert.equal(bloccaInDemo("esporta"), false);
});
test("acceso, blocca e dice QUALE azione", () => {
  azzeraBloccoDemo();
  const visti: string[] = [];
  const spegni = attivaBloccoDemo((a) => visti.push(a));
  for (const azione of AZIONI_VIETATE_IN_DEMO) {
    assert.equal(bloccaInDemo(azione), true, `${azione} deve essere bloccata`);
  }
  assert.deepEqual(visti, [...AZIONI_VIETATE_IN_DEMO]);
  spegni();
});
test("⚠️ e si SPEGNE: un progetto vero non eredita il blocco della demo", () => {
  // Da `/demo` si arriva a `/editor/<id>` senza ricaricare il browser. Un
  // interruttore rimasto acceso murerebbe l'esportazione di un progetto vero,
  // e nessuno collegherebbe quel guasto alla demo vista cinque minuti prima.
  azzeraBloccoDemo();
  const spegni = attivaBloccoDemo(() => {});
  assert.equal(bloccaInDemo("esporta"), true, "in demo non si scarica senza registrarsi (voce 105, Marco 9/9)");
  assert.equal(bloccaInDemo("condividi"), true);
  spegni();
  assert.equal(inDemo(), false);
  assert.equal(bloccaInDemo("condividi"), false);
  assert.equal(bloccaInDemo("esporta"), false, "dopo lo spegnimento si esporta");
});
test("l'id riservato è uno solo, e lo riconosce chi lo chiede", () => {
  assert.equal(ID_PROGETTO_DEMO, "demo");
  assert.equal(eProgettoDemo("demo"), true);
  assert.equal(eProgettoDemo("demo2"), false);
  assert.equal(eProgettoDemo(null), false);
  assert.equal(eProgettoDemo(undefined), false);
});
// ── LE POSIZIONI TROVATE AL SECONDO GIRO ────────────────────────────────────
// ⚠️ Le prime quattro posizioni erano quelle che l'editor usa, e sembravano
// «tutte». Non lo erano: bacheche di squadra, membri, il ponte MCP e i modelli
// dell'Admin prendono anch'essi un id di PROGETTO, da rotte che l'editor non
// chiama mai — quindi nessuna prova sull'editor poteva accorgersene.

test("anche squadra, MCP e modelli Admin sono posizioni di progetto", () => {
  const bloccate = [
    ["POST", "/api/team/board/demo"],
    ["POST", "/api/team/demo/members"],
    ["DELETE", "/api/team/demo/members/u_42"],
    // ⚠️ METODI VERI, LETTI DALLE ROTTE (14/8). Una stesura precedente
    // provava `PATCH /api/mcp/projects/demo`: quella rotta è **solo GET**,
    // quindi il test era verde su una richiesta che nessuno può fare — una
    // prova che non prova niente e intanto sembra copertura.
    ["POST", "/api/mcp/projects/demo/duplica"],
    ["POST", "/api/mcp/projects/demo/commands"],
    ["POST", "/api/mcp/projects/demo/commands/claim"],
    ["POST", "/api/mcp/projects/demo/commands/cmd_7/complete"],
    ["POST", "/api/admin/templates/demo"],
    ["DELETE", "/api/admin/templates/demo"],
    ["PATCH", "/api/admin/manage-templates/demo"],
    ["DELETE", "/api/admin/manage-templates/demo"],
  ] as const;
  for (const [metodo, percorso] of bloccate) {
    assert.equal(
      scritturaSulProgettoDemo(metodo, percorso),
      true,
      `${metodo} ${percorso} scrive sul progetto demo: deve fermarsi`,
    );
  }
});
test("⚠️ un invito che vale «demo» resta un invito valido", () => {
  // È la ragione per cui gli schemi sono ESATTI e non «il segmento dopo team».
  // Un token è opaco: se ne esce uno che vale `demo`, quell'invito deve
  // funzionare come tutti gli altri. Uno schema generico l'avrebbe rifiutato,
  // e il guasto sarebbe stato «alcuni inviti non vanno» — cioè invisibile.
  assert.equal(scritturaSulProgettoDemo("POST", "/api/team/invito/demo"), false);
});
test("le rotte vicine con segmenti letterali non vengono toccate", () => {
  const passano = [
    ["POST", "/api/mcp/projects"],
    ["POST", "/api/mcp/projects/completo"],
    ["POST", "/api/projects/from-template"],
    ["GET", "/api/team/demo/members"],
    ["POST", "/api/team/board"],
  ] as const;
  for (const [metodo, percorso] of passano) {
    assert.equal(
      scritturaSulProgettoDemo(metodo, percorso),
      false,
      `${metodo} ${percorso} non nomina il progetto demo: deve passare`,
    );
  }
});
// ── LA CONTROPROVA STATICA DELL'ACCENSIONE ──────────────────────────────────
// ⚠️ PERCHÉ UNA PROVA CHE LEGGE IL SORGENTE E NON IL COMPORTAMENTO.
// Il difetto da impedire non si vede eseguendo: se qualcuno rimette
// l'accensione nel corpo del componente, o separa di nuovo il cleanup in un
// secondo effetto, tutto continua a funzionare **quasi sempre**. Rompe solo
// nella finestra fra il primo disegno e l'effetto, o passando da `/demo` a un
// progetto vero con il tempismo giusto. È esattamente la classe di difetto che
// una prova dinamica dichiara verde per fortuna.

const sorgenteEditor = readFileSync(
  fileURLToPath(new URL("../src/features/editor/components/editor.tsx", import.meta.url)),
  "utf8",
);

test("il blocco si accende una volta sola, e dentro un useLayoutEffect", () => {
  const chiamate = sorgenteEditor.split("accendiBloccoDemo(").length - 1;
  assert.equal(chiamate, 1, "una sola accensione in tutto il file");

  const inizio = sorgenteEditor.indexOf("useLayoutEffect(() => {");
  assert.ok(inizio > -1, "l'accensione vive in un useLayoutEffect");
  // ⚠️ Le dipendenze sono `[demo, initialData.id]` da quando il progetto
  // attivo si sposta nello stesso effetto: cambiare progetto senza ricaricare
  // deve rifare il giro.
  const fine = sorgenteEditor.indexOf("}, [demo, initialData.id]);", inizio);
  assert.ok(fine > inizio, "l'effetto dipende da `demo` e dall'id, e si chiude");
  const blocco = sorgenteEditor.slice(inizio, fine);

  assert.ok(
    blocco.includes("accendiBloccoDemo(setAzioneVietata)"),
    "⚠️ l'accensione deve stare DENTRO l'effetto, non nel corpo del componente: " +
      "nel corpo e' una scrittura su stato globale durante il render",
  );
  // ⚠️ Il cleanup adesso disfa DUE cose — progetto attivo e gate — quindi non
  // è più un `return spegniBloccoDemo` secco ma un blocco. Quello che conta
  // resta identico: lo spegnimento è il cleanup DI QUESTO effetto. Separarlo
  // lascia il blocco della demo ereditato da un progetto vero.
  assert.ok(
    /return \(\) => \{[\s\S]*spegniBloccoDemo\(\)[\s\S]*\};/.test(blocco),
    "lo spegnimento deve stare nel cleanup di questo effetto",
  );
});
test("nessuno spegnimento sciolto in un secondo effetto", () => {
  // `spegniBloccoDemo` compare due volte: nell'import e come cleanup. Una terza
  // vuol dire che qualcuno ha rimesso in piedi la coppia separata.
  const usi = sorgenteEditor.split("spegniBloccoDemo").length - 1;
  assert.equal(usi, 2, "solo l'import e il cleanup dell'effetto");
});
// ── IL MIDDLEWARE VERO, SU UN'APP HONO VERA ─────────────────────────────────
// ⚠️ PERCHÉ NON BASTAVANO LE FUNZIONI PURE.
// I test qui sopra provano la REGOLA. Non provano che la regola sia collegata,
// che risponda 403, che fermi davvero la rotta a valle, e soprattutto che
// leggendo il corpo non lo consumi. I test diretti di Hono riutilizzano il
// corpo letto, ma l'adattatore Next rifiuta una request già disturbata: per
// questo la guardia deve leggere una copia della request, non `c.req.json()`.
// Quella è la classe di difetto che una prova sulle funzioni pure non può
// vedere per costruzione.

test("⚠️ la guardia legge una copia del corpo per non rompere l'adattatore Next", () => {
  const sorgente = readFileSync(
    new URL("../src/lib/server/demo-guard.ts", import.meta.url),
    "utf8",
  );
  assert.match(sorgente, /c\.req\.raw\.clone\(\)\.json\(\)/);
  assert.doesNotMatch(sorgente, /await c\.req\.json\(\)/);
});

const appDiProva = (conGuardia: boolean) => {
  const registro = { arrivato: false, corpoVisto: null as unknown };
  const app = new Hono().basePath("/api");
  if (conGuardia) app.use("*", guardiaProgettoDemo);
  app.patch("/projects/:id", (c) => {
    registro.arrivato = true;
    return c.json({ ok: true });
      });
      app.post("/notes", async (c) => {
    registro.arrivato = true;
    registro.corpoVisto = await c.req.json();
    return c.json({ ok: true });
      });
      app.post("/boards/:id/carte", async (c) => {
    registro.arrivato = true;
    registro.corpoVisto = await c.req.json();
    return c.json({ ok: true });
      });
      app.patch("/boards/:id", async (c) => {
    registro.arrivato = true;
    registro.corpoVisto = await c.req.json();
    return c.json({ ok: true });
      });
      app.post("/boards", async (c) => {
    registro.arrivato = true;
    registro.corpoVisto = await c.req.json();
    return c.json({ ok: true });
      });
      app.patch("/notes/:id", async (c) => {
    registro.arrivato = true;
    registro.corpoVisto = await c.req.json();
    return c.json({ ok: true });
      });
      // ⚠️ Le tre rotte che mancavano all'app di prova: erano coperte solo dalla
  // funzione pura, cioè dalla regola, non dal collegamento. Una regola giusta
  // montata male si comporta come una regola sbagliata.
  app.patch("/boards/:id/carte/:carta/corpo", async (c) => {
    registro.arrivato = true;
    registro.corpoVisto = await c.req.json();
    return c.json({ ok: true });
      });
      app.post("/projects/from-template", async (c) => {
    registro.arrivato = true;
    registro.corpoVisto = await c.req.json();
    return c.json({ ok: true });
      });
      app.post("/activity", async (c) => {
    registro.arrivato = true;
    registro.corpoVisto = await c.req.json();
    return c.json({ ok: true });
      });
  // Voce 41: le due scritture sulla cronologia e la lettura del contenuto.
  app.post("/collaboration/projects/:id/versions", async (c) => {
    registro.arrivato = true;
    registro.corpoVisto = await c.req.json();
    return c.json({ ok: true });
      });
      app.patch("/collaboration/projects/:id/versions/:versionId", async (c) => {
    registro.arrivato = true;
    registro.corpoVisto = await c.req.json();
    return c.json({ ok: true });
      });
      app.get("/collaboration/projects/:id/versions/:versionId/content", (c) => {
    registro.arrivato = true;
    return c.json({ ok: true });
      });
      return { app, registro };
};

const json = (corpo: unknown) => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(corpo),
});
test("la guardia risponde 403 e la rotta a valle non viene mai chiamata", async () => {
  const { app, registro } = appDiProva(true);
  const r = await app.request("/api/projects/demo", { method: "PATCH" });
      assert.equal(r.status, 403);
  assert.equal((await r.json()).error, "demo-riservato");
  assert.equal(registro.arrivato, false, "⚠️ `next` NON deve essere chiamato");
});
test("⚠️ e togliendo il montaggio la prova diventa rossa", async () => {
  // La controprova del test qui sopra: senza `app.use("*", guardiaProgettoDemo)`
  // la stessa richiesta arriva alla rotta e scrive. Se un giorno qualcuno
  // togliesse quella riga da `route.ts`, il primo test diventerebbe rosso — e
  // questo dimostra che diventerebbe rosso *per il motivo giusto*.
  const { app, registro } = appDiProva(false);
  const r = await app.request("/api/projects/demo", { method: "PATCH" });
      assert.equal(r.status, 200);
  assert.equal(registro.arrivato, true);
});
test("il corpo resta leggibile a valle: la guardia non consuma il flusso", async () => {
  const { app, registro } = appDiProva(true);
  const corpo = { projectId: "prog_vero", text: "una nota" };
  const r = await app.request("/api/notes", json(corpo));
  assert.equal(r.status, 200);
  assert.deepEqual(
    registro.corpoVisto,
    corpo,
    "⚠️ se questo fallisce, OGNI POST del prodotto arriva senza corpo",
  );
});
test("una nota o una scheda sul progetto demo si ferma sul corpo", async () => {
  const { app, registro } = appDiProva(true);
  const r = await app.request("/api/notes", json({ projectId: "demo", text: "x" }));
  assert.equal(r.status, 403);
  assert.equal(registro.arrivato, false);
});
test("le rotte che non nominano la demo passano intatte", async () => {
  const { app, registro } = appDiProva(true);
  const r = await app.request("/api/projects/prog_vero", { method: "PATCH" });
      assert.equal(r.status, 200);
  assert.equal(registro.arrivato, true);
});
test("il rifiuto lascia una riga da leggere", async () => {
  // «Nessuno ci prova» e «non lo stiamo guardando» hanno lo stesso aspetto se
  // il rifiuto è muto.
  const originale = console.warn;
  const righe: string[] = [];
  console.warn = (...a: unknown[]) => righe.push(a.join(" "));
  try {
    const { app } = appDiProva(true);
    await app.request("/api/projects/demo", { method: "PATCH" });
      } finally {
    console.warn = originale;
  }
  assert.equal(righe.length, 1);
  assert.match(righe[0], /\[demo\]/);
  assert.match(righe[0], /PATCH/);
});
// ── E IL MONTAGGIO ESISTE DAVVERO ───────────────────────────────────────────
// I test qui sopra montano la guardia da soli: proverebbero una regola giusta
// anche se in produzione non fosse collegata a niente. Questa riga è l'unica
// che guarda il file vero.
test("la guardia è montata su TUTTE le rotte, prima di ognuna", () => {
  const rotte = readFileSync(
    fileURLToPath(new URL("../src/app/api/[[...route]]/route.ts", import.meta.url)),
    "utf8",
  );
  // ⚠️ ANCORATA A INIZIO RIGA, e la ragione e' una mutazione del 15/8: questa
  // riga diceva `assert.match(rotte, /app\.use\(…\)/)` senza ancora, e una
  // guardia COMMENTATA la soddisfaceva lo stesso — `// app.use("*", …)`
  // contiene la stessa sottostringa. Smontare la protezione lasciava il
  // cancello verde. Ora la riga deve essere viva: nessun `//` davanti.
  assert.match(
    rotte,
    /^\s*app\.use\("\*", guardiaProgettoDemo\);/m,
    "il montaggio deve essere una riga eseguita, non commentata",
  );
  // ⚠️ E PRIMA delle rotte, non dopo: un middleware registrato dopo `.route()`
  // non vede le richieste che quelle rotte hanno già servito.
  assert.ok(
    rotte.indexOf('app.use("*", guardiaProgettoDemo);') < rotte.indexOf("const routes = app"),
    "il montaggio deve precedere la catena delle rotte",
  );
});
test("⚠️ e le stesse rotte, con un id normale, passano", () => {
  // La controprova della matrice qui sopra: se una di queste diventasse
  // rossa vorrebbe dire che la guardia rifiuta progetti veri — un guasto
  // nato dalla protezione, che nessuna prova sui divieti può vedere.
  const passano = [
    ["PATCH", "/api/projects/prog_1"],
    ["DELETE", "/api/projects/prog_1"],
    ["POST", "/api/projects/prog_1/trash"],
    ["POST", "/api/projects/prog_1/restore"],
    ["POST", "/api/projects/prog_1/duplicate"],
    ["POST", "/api/collaboration/projects/prog_1/links"],
    ["DELETE", "/api/collaboration/projects/prog_1/links/lnk_1"],
    ["PATCH", "/api/collaboration/projects/prog_1/comments/cmt_1"],
    ["POST", "/api/collaboration/projects/prog_1/versions/v3/restore"],
    ["POST", "/api/collaboration/projects/prog_1/versions"],
    ["PATCH", "/api/collaboration/projects/prog_1/versions/v3"],
    // ⚠️ E la lettura del contenuto passa ANCHE sul progetto demo: e' una
    // lettura, e la demo puo' guardare la propria cronologia.
    ["GET", "/api/collaboration/projects/demo/versions/v3/content"],
    ["POST", "/api/social/publish/prog_1"],
    ["DELETE", "/api/social/publish/prog_1"],
    ["POST", "/api/social/like/prog_1"],
    ["DELETE", "/api/social/like/prog_1"],
    ["POST", "/api/quality/prog_1"],
    ["POST", "/api/team/board/prog_1"],
    ["POST", "/api/team/prog_1/members"],
    ["DELETE", "/api/team/prog_1/members/u_42"],
    ["POST", "/api/mcp/projects/prog_1/duplica"],
    ["POST", "/api/mcp/projects/prog_1/commands"],
    ["POST", "/api/mcp/projects/prog_1/commands/claim"],
    ["POST", "/api/mcp/projects/prog_1/commands/cmd_7/complete"],
    ["POST", "/api/admin/templates/prog_1"],
    ["DELETE", "/api/admin/templates/prog_1"],
    ["PATCH", "/api/admin/manage-templates/prog_1"],
    ["DELETE", "/api/admin/manage-templates/prog_1"],
  ] as const;
  for (const [metodo, percorso] of passano) {
    assert.equal(
      scritturaSulProgettoDemo(metodo, percorso),
      false,
      `${metodo} ${percorso} è un progetto vero: deve passare`,
    );
  }
});
// ── VOCE 41: LE DUE SCRITTURE SULLA CRONOLOGIA ──────────────────────────────
test("⚠️ dare un nome a una versione del progetto demo si ferma, e il gestore non parte", async () => {
  for (const [metodo, percorso] of [
    ["POST", "/api/collaboration/projects/demo/versions"],
    ["PATCH", "/api/collaboration/projects/demo/versions/v3"],
  ] as const) {
    const { app, registro } = appDiProva(true);
    const r = await app.request(percorso, { ...json({ name: "una versione" }), method: metodo });
    assert.equal(r.status, 403, `${metodo} ${percorso} deve fermarsi`);
    assert.equal(registro.arrivato, false, `${metodo} ${percorso}: il gestore non deve essere raggiunto`);
  }
});
test("⚠️ CONTROESEMPIO: tolta la guardia, le stesse due richieste arrivano al gestore", async () => {
  // Senza questa prova il 403 qui sopra potrebbe venire dal fatto che quelle
  // rotte non esistono nell'app di prova — un verde che si dimostra da solo.
  // Se questa diventa rossa, la matrice sopra non sta piu' misurando la guardia.
  for (const [metodo, percorso] of [
    ["POST", "/api/collaboration/projects/demo/versions"],
    ["PATCH", "/api/collaboration/projects/demo/versions/v3"],
  ] as const) {
    const { app, registro } = appDiProva(false);
    const r = await app.request(percorso, { ...json({ name: "una versione" }), method: metodo });
    assert.equal(r.status, 200, `${metodo} ${percorso} senza guardia deve passare`);
    assert.equal(registro.arrivato, true, `${metodo} ${percorso}: il gestore deve essere raggiunto`);
  }
});
test("⚠️ ma LEGGERE il contenuto di una versione passa anche sulla demo", async () => {
  // Il confine della voce 41: guardare non cambia niente, e la demo puo'
  // guardare la propria cronologia. Se questa diventasse rossa, la guardia
  // starebbe bloccando una lettura — un guasto nato dalla protezione.
  const { app, registro } = appDiProva(true);
  const r = await app.request("/api/collaboration/projects/demo/versions/v3/content");
  assert.equal(r.status, 200);
  assert.equal(registro.arrivato, true, "la lettura arriva al gestore");
});
test("⚠️ una scheda di bacheca sul progetto demo si ferma sul corpo", async () => {
  const { app, registro } = appDiProva(true);
  const r = await app.request("/api/boards/b1/carte", json({ projectId: "demo", titolo: "x" }));
  assert.equal(r.status, 403);
  assert.equal(registro.arrivato, false);
});
test("⚠️ un `projectId` ESTRANEO non blocca le rotte vicine", async () => {
  // È esattamente il caso che la prima stesura rompeva: il campo c'è, vale
  // «demo», ma su queste rotte non indica niente — e devono passare.
  for (const [metodo, percorso] of [
    ["POST", "/api/boards"],
    ["PATCH", "/api/boards/b1"],
    ["PATCH", "/api/notes/n1"],
  ] as const) {
    const { app, registro } = appDiProva(true);
    const corpo = { projectId: "demo", titolo: "una bacheca qualunque" };
    const r = await app.request(percorso, { ...json(corpo), method: metodo });
      assert.equal(r.status, 200, `${metodo} ${percorso} deve passare`);
    assert.deepEqual(registro.corpoVisto, corpo, "e arrivare col suo corpo intatto");
  }
});
// ── IL LOG ATTIVITÀ: SENZA PROGETTO NON PARTE ───────────────────────────────
test("⚠️ `logClientActivity` è un no-op senza progetto attivo", async () => {
  const { logClientActivity, setActiveProject } = await import("../src/lib/activity-client");
  const chiamate: string[] = [];
  const veroFetch = globalThis.fetch;
  globalThis.fetch = ((u: unknown) => {
    chiamate.push(String(u));
    return Promise.resolve(new Response("{}"));
  }) as typeof fetch;
  try {
    setActiveProject(null); // è lo stato della demo
    logClientActivity("export.png");
    logClientActivity("template.use", undefined, "replace");
    assert.deepEqual(
      chiamate,
      [],
      "⚠️ in demo nessuna POST verso /api/activity: il server la rifiuterebbe, " +
        "ma la richiesta partirebbe lo stesso e la promessa «non parte niente» " +
        "sarebbe falsa",
    );

    // Controprova: con un progetto vero la richiesta DEVE partire, altrimenti
    // questa guardia avrebbe spento il registro invece di limitarlo.
    setActiveProject("prog_vero");
    logClientActivity("export.png");
    assert.equal(chiamate.length, 1);
    assert.match(chiamate[0], /\/api\/activity$/);
  } finally {
    globalThis.fetch = veroFetch;
    const { setActiveProject: reset } = await import("../src/lib/activity-client");
    reset(null);
  }
});
// ── L'INVITO FIRMATO SUL PROGETTO DEMO ──────────────────────────────────────
test("⚠️ un invito firmato su «demo» si ferma prima di scrivere l'appartenenza", () => {
  // Il token può valere «demo» senza colpa — è opaco, e la guardia globale lo
  // lascia passare apposta. Quello che conta è il progetto FIRMATO dentro: un
  // invito valido con `projectId: "demo"` sarebbe arrivato a
  // `upsertProjectMember`. Qui si controlla che il rifiuto stia PRIMA.
  const team = readFileSync(
    fileURLToPath(new URL("../src/app/api/[[...route]]/team.ts", import.meta.url)),
    "utf8",
  );
  const inizio = team.indexOf('.post("/invito/:token"');
  assert.ok(inizio > -1, "la rotta dell'invito esiste ancora");
  const lettura = team.indexOf("readInviteToken(", inizio);
  const rifiuto = team.indexOf("eProgettoDemo(read.invite.projectId)", inizio);
  const scrittura = team.indexOf("upsertProjectMember(", inizio);
  assert.ok(rifiuto > -1, "manca il rifiuto sull'invito firmato su «demo»");
  assert.ok(lettura < rifiuto, "il rifiuto arriva dopo aver letto il token");
  assert.ok(
    rifiuto < scrittura,
    "⚠️ e PRIMA di `upsertProjectMember`: dopo, la riga di appartenenza sarebbe già scritta",
  );
});
test("⚠️ progetto attivo e gate della demo vivono nello STESSO effetto", () => {
  // La corsa che questa riga chiude: `setActiveProject(null)` stava in un
  // `useEffect` passivo, che gira DOPO il disegno della pagina. Passando da
  // `/editor/<id>` a `/demo` senza ricaricare il browser, il vecchio
  // `activeProjectId` sopravviveva a quella finestra: un gesto immediato nella
  // demo — applicare un modello, importare un PSD — registrava sul progetto
  // PRECEDENTE. Il log finiva sul lavoro di qualcun altro, e la superficie che
  // promette di non scrivere niente scriveva.
  //
  // ⚠️ È una prova statica perché il difetto è di ORDINE: eseguendo, quasi
  // sempre l'effetto passivo arriva in tempo e tutto sembra a posto.
  const sorgente = readFileSync(
    fileURLToPath(new URL("../src/features/editor/components/editor.tsx", import.meta.url)),
    "utf8",
  );
  const inizio = sorgente.indexOf("useLayoutEffect(() => {");
  assert.ok(inizio > -1);
  const fine = sorgente.indexOf("}, [demo, initialData.id]);", inizio);
  assert.ok(fine > inizio, "l'effetto dipende da `demo` e dall'id del progetto");
  const blocco = sorgente.slice(inizio, fine);

  assert.ok(
    blocco.includes("setActiveProject(demo ? null : initialData.id)"),
    "il progetto attivo si imposta dentro il layout effect",
  );
  assert.ok(
    blocco.includes("accendiBloccoDemo(setAzioneVietata)"),
    "e il gate della demo pure",
  );
  assert.ok(
    blocco.indexOf("setActiveProject(demo ? null : initialData.id)") <
      blocco.indexOf("accendiBloccoDemo(setAzioneVietata)"),
    "⚠️ e in QUESTO ordine: prima si toglie il bersaglio, poi si accende il divieto",
  );
  assert.ok(
    blocco.includes("setActiveProject(null)") && blocco.includes("spegniBloccoDemo()"),
    "e tutti e due si disfano nello stesso cleanup",
  );

  // Nessun secondo effetto che rimetta le mani sul progetto attivo.
  assert.equal(
    sorgente.split("setActiveProject(").length - 1,
    3,
    "⚠️ `setActiveProject` compare solo nell'import e nelle due righe di questo effetto: " +
      "una terza vuol dire che la coppia è tornata separata",
  );
});
test("⚠️ e il commento che diceva «401 e va bene così» non c'è più", () => {
  // Non è pignoleria: quel commento AUTORIZZAVA la richiesta. Finché resta
  // scritto, il prossimo che legge rimette la chiamata pensando che vada bene.
  const client = readFileSync(
    fileURLToPath(new URL("../src/lib/activity-client.ts", import.meta.url)),
    "utf8",
  );
  assert.ok(!/401 e va bene/.test(client), "il vecchio commento contraddittorio è stato tolto");
  assert.match(client, /if \(!target\) return;/, "e la regola è: senza progetto, nessuna richiesta");
});
// ── LE REFERENZE OPACHE: UN TOKEN E UN ID CHE NASCONDONO IL PROGETTO ────────
// La guardia globale legge l'indirizzo, e in questi tre casi l'indirizzo non
// dice niente: un token di revisione e l'id di uno snapshot pubblico sono
// opachi. Il progetto salta fuori solo DOPO aver risolto il record — ed è lì
// che il divieto va messo, prima di servire, scrivere o copiare.

const sorgenteApi = (nome: string) =>
  readFileSync(
    fileURLToPath(new URL(`../src/app/api/[[...route]]/${nome}`, import.meta.url)),
    "utf8",
  );

test("⚠️ un link di revisione firmato su «demo» non risolve", () => {
  const collab = sorgenteApi("collaboration.ts");
  const inizio = collab.indexOf("const activeLink = async (token: string) =>");
  assert.ok(inizio > -1, "`activeLink` esiste ancora");
  const fine = collab.indexOf("\n};", inizio);
  const corpo = collab.slice(inizio, fine);
  assert.ok(
    /eProgettoDemo\(link\.projectId\)/.test(corpo),
    "il rifiuto sta dentro `activeLink`, cioè nel punto in cui il record è risolto",
  );
  assert.ok(
    corpo.indexOf("eProgettoDemo(link.projectId)") < corpo.lastIndexOf("return link;"),
    "e prima di restituirlo",
  );

  // ⚠️ E vale per TUTTE E TRE le rotte, perché passano di lì: se una domani
  // risolvesse il token per conto suo, questa prova non la coprirebbe più.
  for (const rotta of ['"/review/:token"', '"/review/:token/comments"', '"/review/:token/status"']) {
    const dove = collab.indexOf(rotta);
    assert.ok(dove > -1, `la rotta ${rotta} esiste ancora`);
    const blocco = collab.slice(dove, dove + 1800);
    assert.match(blocco, /activeLink\(/, `${rotta} deve risolvere il token con \`activeLink\``);
  }
});
test("⚠️ uno snapshot pubblico legato a «demo» non si serve e non si copia", () => {
  const social = sorgenteApi("social.ts");

  // GET /design/:id — non deve continuare a mostrare un vecchio snapshot demo.
  const design = social.indexOf('"/design/:id"');
  assert.ok(design > -1);
  const bloccoDesign = social.slice(design, design + 2200);
  assert.match(bloccoDesign, /eProgettoDemo\(String\(row\.projectId/, "il rifiuto c'è");
  assert.ok(
    bloccoDesign.indexOf("eProgettoDemo(String(row.projectId") < bloccoDesign.indexOf("optionalUserId"),
    "e arriva prima di comporre la risposta",
  );

  // POST /use/:id — COPIA lo snapshot in un progetto nuovo: il rifiuto deve
  // precedere l'inserimento, altrimenti il progetto è già nato.
  const use = social.indexOf('"/use/:id"');
  assert.ok(use > -1);
  const bloccoUse = social.slice(use, use + 2200);
  assert.match(
    bloccoUse,
    /SELECT "title", "json", "width", "height", "projectId"/,
    "⚠️ `projectId` deve stare nella SELECT: prima non veniva nemmeno letta",
  );
  const rifiuto = bloccoUse.indexOf("eProgettoDemo(String(d.projectId");
  const inserimento = bloccoUse.indexOf(".insert(projects)");
  assert.ok(rifiuto > -1, "il rifiuto c'è");
  assert.ok(inserimento > -1, "e l'inserimento pure");
  assert.ok(
    rifiuto < inserimento,
    "⚠️ il rifiuto deve precedere `.insert(projects)`: dopo, il progetto vero è già nato da un disegno che non doveva essere conservato",
  );
});
test("⚠️ le tre rotte col campo semantico: «demo» si ferma, il valore vero passa", async () => {
  const CASI = [
    {
      nome: "corpo di una scheda di bacheca",
      metodo: "PATCH" as const,
      percorso: "/api/boards/b1/carte/c9/corpo",
      campo: "projectId",
    },
    {
      nome: "copia da un modello",
      metodo: "POST" as const,
      percorso: "/api/projects/from-template",
      campo: "templateId",
    },
    {
      nome: "riga di cronologia",
      metodo: "POST" as const,
      percorso: "/api/activity",
      campo: "targetId",
    },
  ];

  for (const { nome, metodo, percorso, campo } of CASI) {
    {
      const { app, registro } = appDiProva(true);
      const r = await app.request(percorso, { ...json({ [campo]: "demo" }), method: metodo });
      assert.equal(r.status, 403, `${nome}: «demo» nel campo ${campo} deve dare 403`);
      assert.equal((await r.json()).error, "demo-riservato");
      assert.equal(registro.arrivato, false, `${nome}: la rotta a valle non deve essere raggiunta`);
    }
    {
      const { app, registro } = appDiProva(true);
      const corpo = { [campo]: "valore_vero", nota: "demo" };
      const r = await app.request(percorso, { ...json(corpo), method: metodo });
      assert.equal(r.status, 200, `${nome}: un valore vero deve passare`);
      assert.equal(registro.arrivato, true, `${nome}: la rotta a valle deve essere raggiunta`);
      assert.deepEqual(
        registro.corpoVisto,
        corpo,
        `${nome}: e rileggere il corpo intatto — anche con la parola «demo» in un campo che non conta`,
      );
    }
  }
});
