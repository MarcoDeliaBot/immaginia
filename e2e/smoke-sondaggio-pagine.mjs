// ─────────────────────────────────────────────────────────────────────────────
// VOCE 229 (seconda metà) — IL SONDAGGIO NON CONOSCE LA PAGINA (26/8).
//
// Terzo sintomo di Marco sullo stesso progetto: apre, AGGIUNGE UNA PAGINA, e
// la pagina nuova si popola con una copia mal riuscita della pagina 1. La
// causa è una sola: il sondaggio è agganciato al PROGETTO e alla singola tela
// di Fabric — al cambio pagina la tela cambia CONTENUTO ma non identità, e
// `stato` e `foto` restano quelli della pagina precedente. Da lì tre danni:
//
//  1. LA COPIA: al riscaldamento su una pagina appena creata (vuota), gli
//     oggetti della pagina 1 risultano vivi ma assenti dalla tela → il
//     sondaggio li rimaterializza SULLA PAGINA SBAGLIATA. È esattamente ciò
//     che Marco ha visto: le buste di produzione non hanno `collabCursore`,
//     quindi il cancello della prima metà della 229 non li ferma.
//  2. LA STRAGE: con una busta NUOVA (cursore presente), la sanatura della
//     prima metà prende gli stessi oggetti per FANTASMI (vivi, «assenti dalla
//     tela» — ma è la tela della pagina 2!) ed emette `elimina` veri: una
//     sessione aperta sulla pagina 1 se li vede sparire davanti agli occhi,
//     e il suo salvataggio automatico rende la perdita permanente. PEGGIO del
//     difetto di partenza.
//  3. IL VELENO: a riscaldamento finito, `diffFoto` confronta la fotografia
//     della pagina 1 con la tela della pagina 2 → spedisce `elimina` falsi
//     (e, al ritorno, `crea` falsi): ogni cambio pagina sporca la storia.
//
// La prova è ROSSA sul codice di oggi nei tre casi; con la riparazione («la
// stanza è la pagina») deve diventare verde senza toccare i controlli.
//
// Veri: editor, salvataggio, motore del sondaggio, fusione. Finti: servitore
// dei progetti e registro operazioni (contratto delle rotte vere), come in
// smoke-ritorno-eliminato.mjs.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL, launchOptions, scattoDiagnostico } from "./smoke-env.mjs";

const PASSO_MS = 600;
const OGGETTO = "obj_pagina_229";

// ── Il servitore finto dei progetti ──────────────────────────────────────────
const progetto = {
  id: "repro-229-pagine",
  name: "Pagine",
  json: "",
  width: 1080,
  height: 1080,
  userId: "marco",
  isTemplate: null,
  thumbnailUrl: null,
  createdAt: "2026-08-26T00:00:00.000Z",
  updatedAt: "2026-08-26T00:00:00.000Z",
};

// ── Il registro finto delle operazioni ───────────────────────────────────────
let registro = []; // {seq, id, autore, clock, oggetto, campo, valore}
let seq = 0;

// `trattieni`: una promessa che tiene FERMA la lettura del sondaggio finché la
// prova non ha aggiunto la pagina — così il riscaldamento finisce con la tela
// della pagina 2 in modo deterministico, senza corse coi giri.
const rotteFinte = async (p, { trattieni } = {}) => {
  await p.addInitScript((passo) => { window.__SONDAGGIO_MS__ = passo; }, PASSO_MS);
  await p.route("**/api/projects/**", (route) => {
    const req = route.request();
    if (req.method() === "PATCH") {
      try {
        const corpo = JSON.parse(req.postData() || "{}");
        if (typeof corpo.json === "string") progetto.json = corpo.json;
      } catch {}
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: { id: progetto.id, updatedAt: new Date().toISOString() } }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: progetto }),
    });
  });
  await p.route("**/api/quality/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
  );
  await p.route("**/api/collaboration/projects/**", async (route) => {
    const req = route.request();
    if (req.method() === "POST") {
      let corpo = {};
      try { corpo = JSON.parse(req.postData() || "{}"); } catch {}
      for (const op of corpo.ops ?? []) {
        if (registro.some((r) => r.id === op.id)) continue; // ON CONFLICT DO NOTHING
        registro.push({ seq: ++seq, id: op.id, autore: "marco", clock: op.clock, oggetto: op.oggetto, campo: op.campo, valore: op.valore });
      }
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ data: { ricevute: (corpo.ops ?? []).length } }),
      });
    }
    if (trattieni) await trattieni();
    const after = Number(new URL(req.url()).searchParams.get("after") ?? 0);
    const ops = registro.filter((r) => r.seq > after);
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: { ops, cursore: ops.length ? ops[ops.length - 1].seq : after, presenti: [], me: "marco", ruolo: "owner" },
      }),
    });
  });
};

const b = await chromium.launch(launchOptions);
let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };

const finoA = async (cond, timeout, cosa) => {
  const da = Date.now();
  while (!cond()) {
    if (Date.now() - da > timeout) throw new Error(`tempo scaduto: ${cosa}`);
    await new Promise((r) => setTimeout(r, 100));
  }
};

const apriSessione = async (opzioni = {}) => {
  const ctx = await b.newContext();
  const p = await ctx.newPage();
  await rotteFinte(p, opzioni);
  await p.goto(`${BASE_URL}/editor/${progetto.id}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await p.waitForFunction(() => !!window.__ed, { timeout: 60000 });
  return p;
};

// Gli oggetti col nostro id sulla tela CORRENTE (0 = non c'è, 2 = doppione).
const quanti = (p) =>
  p.evaluate((id) => window.__ed.canvas.getObjects().filter((x) => x.objectId === id).length, OGGETTO);

const aspettaOggetto = (p) =>
  p.waitForFunction(
    (id) => !!window.__ed?.canvas.getObjects().find((x) => x.objectId === id),
    OGGETTO,
    { timeout: 30000 },
  );

const aggiungiPagina = async (p) => {
  const fatta = await p.evaluate(() => window.__ed.addPage());
  if (!fatta) throw new Error("addPage ha rifiutato");
  await p.waitForFunction(() => window.__ed.getPages().length >= 2, null, { timeout: 15000 });
};

const tornaAllaPrima = async (p) => {
  await p.evaluate(() => window.__ed.switchPage(window.__ed.getPages()[0].id));
  await p.waitForFunction(
    () => window.__ed.getActivePageId() === window.__ed.getPages()[0].id,
    null,
    { timeout: 15000 },
  );
};

// Il seme (fotografia di json e registro dopo la nascita), per ripartire
// uguali a ogni caso.
let semeJson = "";
let semeRegistro = [];
let semeSeq = 0;
const ripristina = () => {
  progetto.json = semeJson;
  registro = semeRegistro.map((r) => ({ ...r }));
  seq = semeSeq;
};

try {
  // ── IL SEME: un progetto con un oggetto sulla pagina 1, storia e busta
  //    d'accordo (il crea è nel registro, il json è salvato col cursore) ─────
  const s = await apriSessione();
  await s.waitForTimeout(PASSO_MS * 5); // riscaldamento (progetto vuoto: 4 giri)
  await s.evaluate((id) => {
    const r = new window.__fabric.Rect({ left: 100, top: 100, width: 160, height: 120, fill: "#aa3366" });
    r.objectId = id;
    window.__ed.canvas.add(r);
    window.__ed.canvas.requestRenderAll();
  }, OGGETTO);
  await finoA(() => registro.some((r) => r.oggetto.includes(OGGETTO) && r.campo === "crea"), 20000, "il crea nella storia");
  await finoA(() => progetto.json.includes(OGGETTO), 20000, "il json salvato con l'oggetto");
  // il cursore si consolida dopo l'eco del crea: un ritocco fa ripartire il
  // salvataggio, così la busta lo scrive
  await s.waitForTimeout(PASSO_MS * 3);
  await s.evaluate((id) => {
    const o = window.__ed.canvas.getObjects().find((x) => x.objectId === id);
    o.set({ left: 140 }); o.setCoords();
    window.__ed.canvas.fire("object:modified", { target: o });
    window.__ed.canvas.requestRenderAll();
  }, OGGETTO);
  await finoA(() => progetto.json.includes("collabCursore"), 20000, "la busta col cursore consolidato");
  await s.context().close();
  semeJson = progetto.json;
  semeRegistro = registro.map((r) => ({ ...r }));
  semeSeq = seq;
  check(true, `seme pronto: ${semeRegistro.length} operazioni, busta col cursore`);

  // ── CASO 1 · LA COPIA (la busta di produzione, senza cursore) ─────────────
  // Chi apre e aggiunge subito una pagina si ritrova gli oggetti della
  // pagina 1 rimaterializzati sulla pagina 2.
  {
    ripristina();
    const busta = JSON.parse(progetto.json);
    delete busta.collabCursore; // le buste salvate prima della 229 sono così
    progetto.json = JSON.stringify(busta);
    let sblocca;
    const cancello = new Promise((r) => { sblocca = r; });
    const p = await apriSessione({ trattieni: () => cancello });
    await aspettaOggetto(p); // la pagina 1 è carica: la sua fotografia è al sicuro
    await aggiungiPagina(p); // ora la tela è la pagina 2, vuota
    sblocca(); // il sondaggio può leggere: il riscaldamento finisce QUI
    await p.waitForTimeout(PASSO_MS * 7);
    const copie = await quanti(p);
    await scattoDiagnostico(p, { path: "e2e/out-repro-229-pagina2.png" });
    check(copie === 0, `1) la pagina nuova resta vuota: nessuna copia della pagina 1 (trovate ${copie})`);
    await p.context().close();
  }

  // ── CASO 2 · LA STRAGE (busta col cursore, due sessioni) ──────────────────
  // La sanatura della prima metà scambia gli oggetti della pagina 1 per
  // fantasmi (la tela che guarda è la pagina 2) ed emette elimina VERI: chi
  // sta lavorando sulla pagina 1 se li vede sparire.
  {
    ripristina();
    const a = await apriSessione();
    await aspettaOggetto(a);
    await a.waitForTimeout(PASSO_MS * 4); // riscaldamento di A finito, foto fatta
    let sblocca;
    const cancello = new Promise((r) => { sblocca = r; });
    const p = await apriSessione({ trattieni: () => cancello });
    await aspettaOggetto(p);
    await aggiungiPagina(p);
    sblocca();
    await p.waitForTimeout(PASSO_MS * 7);
    const eliminaFalsi = registro.filter((r) => r.oggetto.includes(OGGETTO) && r.campo === "elimina").length;
    check(eliminaFalsi === 0, `2) nessun elimina di sanatura per l'oggetto della pagina 1 (trovati ${eliminaFalsi})`);
    await a.waitForTimeout(PASSO_MS * 4); // ad A basta un giro per riceverli
    const ancoraDaA = await quanti(a);
    await scattoDiagnostico(a, { path: "e2e/out-repro-229-strage.png" });
    check(ancoraDaA === 1, `2) la sessione sulla pagina 1 conserva il suo oggetto (ne vede ${ancoraDaA})`);
    await a.context().close();
    await p.context().close();
  }

  // ── CASO 3 · IL VELENO (cambio pagina a riscaldamento finito) ─────────────
  // diffFoto confronta la fotografia della pagina 1 con la tela della 2:
  // elimina falsi all'andata, crea falsi al ritorno.
  {
    ripristina();
    const p = await apriSessione();
    await aspettaOggetto(p);
    await p.waitForTimeout(PASSO_MS * 4); // riscaldamento finito sulla pagina 1
    await aggiungiPagina(p);
    await p.waitForTimeout(PASSO_MS * 4);
    const eliminaFalsi = registro.filter((r) => r.oggetto.includes(OGGETTO) && r.campo === "elimina").length;
    check(eliminaFalsi === 0, `3) andare sulla pagina 2 non spedisce elimina falsi (trovati ${eliminaFalsi})`);
    await tornaAllaPrima(p);
    await p.waitForTimeout(PASSO_MS * 4);
    const creaTotali = registro.filter((r) => r.oggetto.includes(OGGETTO) && r.campo === "crea").length;
    check(creaTotali === 1, `3) tornare sulla pagina 1 non rispedisce crea falsi (crea totali ${creaTotali})`);
    const dopoIlGiro = await quanti(p);
    check(dopoIlGiro === 1, `3) e la pagina 1 è ancora intera (oggetti col nostro id: ${dopoIlGiro})`);
    await p.context().close();
  }
} catch (e) {
  console.log("FAIL · eccezione:", String(e));
  ok = false;
} finally {
  await b.close();
}

console.log(ok
  ? "\n✓ voce 229 (pagine): il sondaggio conosce la pagina, niente copie, stragi o veleni"
  : "\n✗ voce 229 (pagine): il sondaggio è cieco alla pagina (copie/elimina falsi/perdite)");
process.exit(ok ? 0 : 1);
