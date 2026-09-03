// ─────────────────────────────────────────────────────────────────────────────
// VOCE 248 — L'OSPITE CHE MODIFICA, A DUE SESSIONI: proprietario + ospite,
// la revoca A CALDO, la controprova avversaria, l'interruttore spento.
//
// ── COSA È VERO E COSA È FINTO — dichiarato, come chiede la lettera ──
// Veri: i CLIENT — la pagina dell'ospite (`/review/<gettone>/modifica`), la
// porta col nome, l'editor in modalità ospite, il sondaggio con `via` e
// `onSolaLettura`, il banner di sola lettura, la pagina di revisione che
// manda gli editor nell'editor, l'editor del proprietario.
// Finto: il SERVITORE, che questa prova impersona con `page.route` replicando
// il contratto delle rotte vere — le rotte ospite (`/review/:token/progetto`,
// `/review/:token/ops` POST e GET: 201 con l'autore `ospite:<link>:<sessione>`
// scritto dal servitore, 404 `expired` dopo la revoca, 403 `editor-links-off`
// a interruttore spento) e quelle dei membri per il proprietario.
// Il contratto VERO di quelle rotte è provato altrove, chiamato davvero:
// `tests/collaborazione-ospite-rotte.test.ts` (banco pg-proxy, 11 prove: la
// revoca a caldo DENTRO il lucchetto, l'identità dal server, il degrado).
// Questa prova misura quindi: che i due client convergano davvero, che il
// ritiro arrivi all'ospite entro UN giro di sondaggio, e che dopo il ritiro
// l'ospite non produca più niente che il proprietario possa vedere.
// Una catena contro l'app vera (server + database) non gira su questa
// macchina: il clone non ha `DATABASE_URL`. Dichiarato in ricevuta.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";

const PROGETTO = {
  id: "collab-248-e2e",
  name: "Condivisione modificabile",
  json: "",
  width: 1080,
  height: 1080,
  userId: "anna",
  isTemplate: null,
  thumbnailUrl: null,
  createdAt: "2026-09-03T00:00:00.000Z",
  updatedAt: "2026-09-03T00:00:00.000Z",
};
const GETTONE = "gettone-editor-248-lungo-abbastanza-per-zod-xyz";
const LINK_ID = "lnk-248";
const PASSO_MS = 700;
const OGGETTO_OSPITE = "obj_ospite_248";
const OGGETTO_PADRONE = "obj_padrone_248";
const OGGETTO_DOPO_REVOCA = "obj_dopo_revoca_248";

// ── Il servitore finto ───────────────────────────────────────────────────────
const registro = []; // {seq, id, autore, clock, oggetto, campo, valore}
let seq = 0;
const presenze = new Map(); // autore → {nome, at}
const stato = { revocato: false, interruttore: true, piano: "pro" };
const conta = { postOspite: 0, postOspiteRespinti: 0, getOspite: 0, versioniSicurezza: 0 };
let sessioni = 0;

const json = (route, status, body) =>
  route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

/** La stessa sequenza del server: gettone → ruolo → interruttore → piano. */
const ingressoOspite = () => {
  if (stato.revocato) return { stato: 404, errore: "expired" };
  if (!stato.interruttore) return { stato: 403, errore: "editor-links-off" };
  if (stato.piano === "gratis") return { stato: 403, errore: "plan-required" };
  return null;
};

const gestoreOspite = (sessione) => async (route) => {
  const req = route.request();
  const url = new URL(req.url());
  const me = `ospite:${LINK_ID}:${sessione}`;
  const rifiuto = ingressoOspite();
  if (url.pathname.endsWith("/progetto")) {
    if (rifiuto) return json(route, rifiuto.stato, { error: rifiuto.errore });
    return json(route, 200, { data: PROGETTO, me, link: { id: LINK_ID, role: "editor" } });
  }
  if (url.pathname.endsWith("/ops")) {
    if (req.method() === "POST") {
      conta.postOspite += 1;
      if (rifiuto) { conta.postOspiteRespinti += 1; return json(route, rifiuto.stato, { error: rifiuto.errore }); }
      if (![...registro].some((r) => r.autore === me)) conta.versioniSicurezza += 1;
      let corpo = {};
      try { corpo = JSON.parse(req.postData() || "{}"); } catch {}
      for (const op of corpo.ops ?? []) {
        if (registro.some((r) => r.id === op.id)) continue;
        // L'autore lo scrive IL SERVITORE: quello del corpo non conta.
        registro.push({ seq: ++seq, id: op.id, autore: me, clock: op.clock, oggetto: op.oggetto, campo: op.campo, valore: op.valore });
      }
      return json(route, 201, { data: { ricevute: (corpo.ops ?? []).length } });
    }
    conta.getOspite += 1;
    if (rifiuto) return json(route, rifiuto.stato, { error: rifiuto.errore });
    const nome = url.searchParams.get("nome") ?? "Ospite";
    presenze.set(me, { nome: `${nome} (ospite)`, at: Date.now() });
    const after = Number(url.searchParams.get("after") ?? 0);
    const ops = registro.filter((r) => r.seq > after);
    const presenti = [...presenze].filter(([u, p]) => u !== me && Date.now() - p.at < 10_000).map(([, p]) => ({ userId: "", nome: p.nome }));
    return json(route, 200, { data: { ops, cursore: ops.length ? ops[ops.length - 1].seq : after, presenti, me, ruolo: "editor" } });
  }
  // la vista di revisione: un link editor porta nell'editor
  return json(route, 200, { project: PROGETTO, role: "editor", expiresAt: "2999-12-31T00:00:00.000Z", comments: [], versions: [], review: { status: "in_review" } });
};

const gestorePadrone = async (route) => {
  const req = route.request();
  const me = "anna";
  if (req.method() === "POST") {
    let corpo = {};
    try { corpo = JSON.parse(req.postData() || "{}"); } catch {}
    for (const op of corpo.ops ?? []) {
      if (registro.some((r) => r.id === op.id)) continue;
      registro.push({ seq: ++seq, id: op.id, autore: me, clock: op.clock, oggetto: op.oggetto, campo: op.campo, valore: op.valore });
    }
    return json(route, 201, { data: { ricevute: (corpo.ops ?? []).length } });
  }
  presenze.set(me, { nome: "Anna", at: Date.now() });
  const after = Number(new URL(req.url()).searchParams.get("after") ?? 0);
  const ops = registro.filter((r) => r.seq > after);
  const presenti = [...presenze].filter(([u, p]) => u !== me && Date.now() - p.at < 10_000).map(([u, p]) => ({ userId: u, nome: p.nome }));
  return json(route, 200, { data: { ops, cursore: ops.length ? ops[ops.length - 1].seq : after, presenti, me, ruolo: "owner" } });
};

const b = await chromium.launch(launchOptions);
let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };

const apriPadrone = async () => {
  const ctx = await b.newContext();
  const p = await ctx.newPage();
  await p.addInitScript((passo) => { window.__SONDAGGIO_MS__ = passo; }, PASSO_MS);
  await p.route("**/api/projects/**", (route) =>
    route.request().method() === "PATCH"
      ? json(route, 200, { data: { id: PROGETTO.id, updatedAt: "2030-01-01T00:00:00.000Z" } })
      : json(route, 200, { data: PROGETTO }),
  );
  await p.route("**/api/quality/**", (route) => json(route, 200, {}));
  await p.route("**/api/collaboration/projects/**", gestorePadrone);
  await p.goto(`${BASE_URL}/editor/${PROGETTO.id}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await p.waitForFunction(() => !!window.__ed, { timeout: 60000 });
  return p;
};

const apriOspite = async (nome, { dallaRevisione = false } = {}) => {
  const sessione = `s${++sessioni}`.padEnd(12, "x");
  const ctx = await b.newContext(); // finestra anonima: NESSUN account
  const p = await ctx.newPage();
  await p.addInitScript((passo) => { window.__SONDAGGIO_MS__ = passo; }, PASSO_MS);
  await p.route("**/api/quality/**", (route) => json(route, 200, {}));
  await p.route("**/api/projects/**", (route) => json(route, 401, { error: "Unauthorized" }));
  await p.route("**/api/collaboration/review/**", gestoreOspite(sessione));
  await p.goto(`${BASE_URL}/review/${GETTONE}${dallaRevisione ? "" : "/modifica"}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  return { p, sessione, me: `ospite:${LINK_ID}:${sessione}` };
};

const entraConNome = async (p, nome) => {
  await p.waitForSelector('[data-testid="ospite-nome-campo"]', { timeout: 30000 });
  await p.fill('[data-testid="ospite-nome-campo"]', nome);
  await p.click('[data-testid="ospite-entra"]');
  await p.waitForFunction(() => !!window.__ed, { timeout: 60000 });
};

const aggiungiRettangolo = (p, id, fill) =>
  p.evaluate(([id, fill]) => {
    const r = new window.__fabric.Rect({ left: 80, top: 80, width: 100, height: 60, fill });
    r.objectId = id;
    window.__ed.canvas.add(r);
    window.__ed.canvas.requestRenderAll();
  }, [id, fill]);
const ha = (p, id) => p.evaluate((id) => !!window.__ed?.canvas.getObjects().find((x) => x.objectId === id), id);
const aspettaOggetto = (p, id, timeout = 20000) =>
  p.waitForFunction((id) => !!window.__ed?.canvas.getObjects().find((x) => x.objectId === id), id, { timeout });

try {
  // ── C2: un link editor porta nell'editor, non nella vista di revisione ────
  const dallaRevisione = await apriOspite("Giulia", { dallaRevisione: true });
  await dallaRevisione.p.waitForURL(/\/review\/[^/]+\/modifica$/, { timeout: 30000 });
  check(true, "C2) la pagina di revisione manda un link editor nell'editor dell'ospite");
  await dallaRevisione.p.context().close();

  // ── Le due sessioni ────────────────────────────────────────────────────────
  const anna = await apriPadrone();
  const giulia = await apriOspite("Giulia");
  await entraConNome(giulia.p, "Giulia");
  await anna.waitForTimeout(PASSO_MS * 6); // riscaldamento dei due motori
  check(await giulia.p.$('[data-testid="ospite-barra"]') !== null, "l'ospite vede la barra col suo nome e l'invito a registrarsi");

  // ── C3: l'ospite scrive, il proprietario vede — con l'autore del servitore ─
  await aggiungiRettangolo(giulia.p, OGGETTO_OSPITE, "#336699");
  const da = Date.now();
  await aspettaOggetto(anna, OGGETTO_OSPITE);
  check(true, `C3) l'oggetto creato dall'ospite è comparso dal proprietario in ${Date.now() - da} ms`);
  // ⚠️ La chiave dell'oggetto porta la PAGINA dentro (voce 229: `<pagina>:<id>`): si confronta la coda, non l'uguaglianza.
  const opOspite = registro.find((r) => String(r.oggetto).endsWith(OGGETTO_OSPITE));
  check(opOspite?.autore === giulia.me, `C3) nel registro l'autore è quello del servitore (${opOspite?.autore})`);
  check(conta.versioniSicurezza === 1, "C3) la prima scrittura della sessione ha congelato una versione di sicurezza (contratto del servitore)");
  const titoli = await anna.$$eval('[data-testid="presenza-avatar"]', (nodi) => nodi.map((n) => n.title));
  check(titoli.includes("Giulia (ospite)"), `C3) il proprietario vede «Giulia (ospite)» nella presenza (${JSON.stringify(titoli)})`);

  // ── C4: il proprietario scrive, l'ospite vede ──────────────────────────────
  await aggiungiRettangolo(anna, OGGETTO_PADRONE, "#cc3300");
  await aspettaOggetto(giulia.p, OGGETTO_PADRONE);
  check(true, "C4) la convergenza è nei due sensi");

  // ── C5: LA REVOCA A CALDO, con l'ospite a editor aperto ───────────────────
  stato.revocato = true;
  const daRevoca = Date.now();
  await giulia.p.waitForSelector('[data-testid="ospite-sola-lettura"]', { timeout: PASSO_MS * 6 });
  const attesaBanner = Date.now() - daRevoca;
  const motivo = await giulia.p.getAttribute('[data-testid="ospite-sola-lettura"]', "data-motivo");
  check(attesaBanner <= PASSO_MS * 3, `C5) il banner di sola lettura è arrivato in ${attesaBanner} ms (≤ ${PASSO_MS * 3}: un giro di sondaggio più margine)`);
  check(motivo === "expired", `C5) il motivo è quello del servitore (${motivo})`);
  // l'ospite, senza ricaricare, prova SUBITO a scrivere
  const respintiPrima = conta.postOspiteRespinti;
  await aggiungiRettangolo(giulia.p, OGGETTO_DOPO_REVOCA, "#00aa55");
  await giulia.p.waitForTimeout(PASSO_MS * 5);
  check(!registro.some((r) => String(r.oggetto).endsWith(OGGETTO_DOPO_REVOCA)), "C5) l'oggetto creato dopo la revoca NON è nel registro");
  check(!(await ha(anna, OGGETTO_DOPO_REVOCA)), "C5) …e non compare mai dal proprietario");
  check(conta.postOspiteRespinti === respintiPrima, "C5) il client ha smesso di consegnare (nessuna POST dopo il banner: la coda non si spedisce e non si finge salvata)");
  check(await ha(giulia.p, OGGETTO_PADRONE), "C5) l'editor dell'ospite resta aperto in vista, con il lavoro del proprietario");

  // ── C5b: la controprova avversaria — il gettone rigiocato A MANO ───────────
  const risposta = await giulia.p.evaluate(async (gettone) => {
    const r = await fetch(`/api/collaboration/review/${gettone}/ops`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ops: [{ id: "op-curl-1", clock: 99, oggetto: "obj_curl", campo: "left", valore: 1 }] }),
    });
    return { status: r.status, body: await r.text() };
  }, GETTONE);
  check(risposta.status === 404 && risposta.body === JSON.stringify({ error: "expired" }), `C5b) un ospite revocato che manda scritture a mano riceve ${risposta.status} ${risposta.body}`);
  check(!registro.some((r) => r.id === "op-curl-1"), "C5b) e la scrittura non entra nel registro");

  // ── L'ospite ricarica dopo la revoca: la porta è chiusa ────────────────────
  await giulia.p.reload({ waitUntil: "domcontentloaded" });
  await giulia.p.waitForSelector('[data-testid="ospite-porta-chiusa"]', { timeout: 30000 });
  check((await giulia.p.getAttribute('[data-testid="ospite-porta-chiusa"]', "data-motivo")) === "expired", "ricarica) dopo la revoca la porta dice «link non più attivo»");
  await giulia.p.context().close();

  // ── L'INTERRUTTORE SPENTO: la porta è chiusa con le sue parole ────────────
  stato.revocato = false;
  stato.interruttore = false;
  const spento = await apriOspite("Carla");
  await spento.p.waitForSelector('[data-testid="ospite-porta-chiusa"]', { timeout: 30000 });
  check((await spento.p.getAttribute('[data-testid="ospite-porta-chiusa"]', "data-motivo")) === "editor-links-off", "spento) a interruttore spento l'ospite trova la porta chiusa: «editor-links-off»");
  await spento.p.context().close();

  // ── IL PROPRIETARIO TORNATO GRATIS: il link degrada ───────────────────────
  stato.interruttore = true;
  stato.piano = "gratis";
  const gratis = await apriOspite("Dino");
  await gratis.p.waitForSelector('[data-testid="ospite-porta-chiusa"]', { timeout: 30000 });
  check((await gratis.p.getAttribute('[data-testid="ospite-porta-chiusa"]', "data-motivo")) === "plan-required", "gratis) col proprietario Gratis la porta dice «plan-required»");
  await gratis.p.context().close();

  console.log(`   · contatori: ${conta.postOspite} POST ospite (${conta.postOspiteRespinti} respinte), ${conta.getOspite} GET ospite, ${registro.length} operazioni in storia`);
} catch (e) {
  console.log("FAIL · eccezione:", String(e));
  ok = false;
} finally {
  await b.close();
}

console.log(ok
  ? "\n✓ ospite che modifica, a due sessioni: tutte le verifiche superate"
  : "\n✗ ospite che modifica, a due sessioni: fallito");
process.exit(ok ? 0 : 1);
