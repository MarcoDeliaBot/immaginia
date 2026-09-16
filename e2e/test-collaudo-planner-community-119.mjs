// ─────────────────────────────────────────────────────────────────────────────
// VOCE 119 — COLLAUDO DI PLANNER E COMMUNITY DOPO LA MIGRAZIONE, PARTE VIVA
// (15/9). Server di produzione (`next start`), browser vero, banco PGlite
// migrato (`scripts/db-locale-finto.mjs`, migrazioni 0001 → 0020 + colonne
// runtime di `user` da admin-migrations, idioma di prova-258-semina).
//
// ⚠️ DIVISIONE ONESTA DEL LAVORO (dichiarata al Passo 0):
// le SCRITTURE del Planner e della Community (crea, pubblica, copia,
// preferiti, segnalazioni, moderazione) passano tutte da `getDbTx`
// (src/db/drizzle-tx.ts: Pool neon-serverless su WEBSOCKET). Il banco finto
// serve il protocollo HTTP di Neon, non il wire protocol: quelle rotte qui
// rispondono 503 (misurato) e la UI ricade in locale col toast dichiarato.
// Le scritture sono quindi collaudate in `tests/collaudo-scritture-119.mock-test.ts`
// (idioma 262: stesse rotte montate come in produzione, transazioni vere su
// PGlite). Questa parte misura ciò che il banco può servire davvero:
//
//   1. account nuovo → il Planner si apre dal dashboard; il salvataggio
//      RICADE IN LOCALE col messaggio promesso; lo stile in locale è completo
//      e valido; dopo la semina nel banco il reload lo riapre dal cloud;
//   2. la galleria community APRE (la correzione 404 della lettera 289,
//      dal vivo, anonimo e con sessione);
//   3. bob vede la scheda di alice con il nome dell'autrice; il preferito
//      ottimistico torna indietro quando il cloud non arriva (rollback);
//   4. PRIVACY (priorità del giro) — letture: uno stile privato di alice
//      non esiste per bob (404), per l'anonimo (401); la lista di bob non
//      contiente nulla di alice; le scritture altrui sono in parte B;
//   5. dati PRE-MIGRAZIONE: righe senza le colonne della 0019 lette dal
//      codice nuovo, in lista privata e in galleria, senza 500.
//
// ── COME SI ACCENDE IL BANCO E IL SERVER ──
//   node scripts/db-locale-finto.mjs --porta=4499 --dati=./.banco-119
//   # poi, sul banco: colonne runtime di user (idioma 258) — vedi il referto
//   DATABASE_URL=postgresql://finto:finto@127.0.0.1:5432/finto \
//   DB_LOCALE_FINTO=http://127.0.0.1:4499/sql AUTH_SECRET=… \
//   AUTH_TRUST_HOST=true RATE_LIMIT_STORE=memoria npx next start -p 3027
//   BASE_URL=http://localhost:3027 FINTO_SQL_URL=http://127.0.0.1:4499/sql \
//   AUTH_SECRET=… node e2e/test-collaudo-planner-community-119.mjs
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { encode } from "@auth/core/jwt";
import { BASE_URL } from "./e2e-base.mjs";

const SEGRETO = process.env.AUTH_SECRET || "segreto-banco-119";
const FINTO = process.env.FINTO_SQL_URL || "";

const ALICE = "alice-119";
const BOB = "bob-119";
const VECCHIO = "vecchio-119"; // l'account pre-migrazione
const STILE_PRIVATO = "style-privato-119";
const STILE_VECCHIO = "style-vecchio-119";
const PUB_VECCHIO = "pub-vecchio-119";

const ok = [], ko = [], note = [];
const check = (cond, msg) => {
  (cond ? ok : ko).push(msg);
  console.log(cond ? "  ✅" : "  ❌", msg);
};
const nota = (msg) => { note.push(msg); console.log("  ℹ️ ", msg); };
const sezione = (t) => console.log(`\n── ${t} ──`);

/** Una query sul banco finto: righe come OGGETTI per nome colonna. */
const sqlFinto = async (query, params = []) => {
  const r = await fetch(FINTO, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, params }),
  });
  if (!r.ok) throw new Error(`banco ${r.status}: ${await r.text()}`);
  const esito = await r.json();
  const nomi = (esito.fields ?? []).map((f) => f.name);
  return (esito.rows ?? []).map((riga) =>
    Array.isArray(riga) ? Object.fromEntries(riga.map((v, i) => [nomi[i], v])) : riga,
  );
};

/** Chiamata API VERA dal contesto browser (i cookie viaggiano da soli). */
const api = (page, metodo, percorso, corpo) => {
  const assoluto = new URL(percorso, BASE_URL).href;
  return page.evaluate(
    async ({ metodo, assoluto, corpo }) => {
      const r = await fetch(assoluto, {
        method: metodo,
        credentials: "include",
        headers: corpo ? { "Content-Type": "application/json" } : undefined,
        body: corpo ? JSON.stringify(corpo) : undefined,
      });
      let JSONBody = null;
      try { JSONBody = await r.json(); } catch { JSONBody = null; }
      return { status: r.status, body: JSONBody };
    },
    { metodo, assoluto, corpo },
  );
};

const cookieDi = async (utente) => ({
  name: "authjs.session-token",
  value: await encode({ token: { id: utente, sub: utente }, secret: SEGRETO, salt: "authjs.session-token", maxAge: 3600 }),
  url: BASE_URL,
});

// ═══════════════════════════════ SEMINA (DB) ═══════════════════════════════
if (!FINTO) {
  console.error("Serve FINTO_SQL_URL (il banco finto): questo collaudo semina e verifica lì.");
  process.exit(1);
}
sezione("SEMINA [DB]: tre account sul banco migrato");
await sqlFinto(
  `INSERT INTO "user" ("id","name","email","handle","role") VALUES
     ($1,'Alice 119','alice-119@esempio.invalid','alice-119',''),
     ($2,'Bob 119','bob-119@esempio.invalid','bob-119',''),
     ($3,'Vecchio 119','vecchio-119@esempio.invalid','vecchio-119','')
   ON CONFLICT ("id") DO NOTHING`,
  [ALICE, BOB, VECCHIO],
);
await sqlFinto(
    `DELETE FROM "planner_style_publication_favorite" WHERE "userId" LIKE '%-119'
       OR "publicationId" IN (SELECT "id" FROM "planner_style_publication" WHERE "authorId" LIKE '%-119')`);
  await sqlFinto(`DELETE FROM "social_report" WHERE "reporterId" LIKE '%-119'`);
  await sqlFinto(`DELETE FROM "planner_style_publication" WHERE "authorId" LIKE '%-119'`);
  await sqlFinto(`DELETE FROM "planner_style" WHERE "userId" LIKE '%-119'`);
  const nUtenti = (await sqlFinto(
    `SELECT count(*)::int AS n FROM "user" WHERE "id" = ANY($1)`,
    [[ALICE, BOB, VECCHIO]],
  ))[0]?.n;
  check(Number(nUtenti) === 3, `tre account seminati (${nUtenti}/3)`);

// ═══════════════════════════════ IL BROWSER ═══════════════════════════════
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const nuovoCtx = async (utente) => {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
  if (utente) await ctx.addCookies([await cookieDi(utente)]);
  const page = await ctx.newPage();
  await page.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });
  return page;
};
const paginaA = await nuovoCtx(ALICE);
const paginaB = await nuovoCtx(BOB);
const paginaV = await nuovoCtx(VECCHIO);
const paginaAnonima = await nuovoCtx();
// ogni pagina deve VIVERE su una pagina reale: da about:blank il fetch verso
// il server verrebbe rifiutato dal browser stesso
for (const pagina of [paginaA, paginaB, paginaV, paginaAnonima]) {
  await pagina.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded", timeout: 120_000 });
}

/** Apre il Planner Studio dal dashboard e arriva alla galleria dei temi. */
const apriStudio = async (pagina) => {
  await pagina.goto(`${BASE_URL}/dashboard`, { waitUntil: "domcontentloaded", timeout: 120_000 });
  await pagina.waitForSelector('[data-testid="cockpit-path-planner"]', { timeout: 120_000 });
  await pagina.locator('[data-testid="cockpit-path-planner"]').click();
  await pagina.waitForSelector('[data-testid="planner-studio"]', { timeout: 60_000 });
  for (let i = 0; i < 4; i++) {
    if (await pagina.locator('[data-testid="planner-style-gallery"]').count()) return;
    if (!(await pagina.locator('[data-testid="planner-next"]').count())) return;
    await pagina.locator('[data-testid="planner-next"]').click().catch(() => {});
    await pagina.waitForTimeout(600);
  }
};
const toastDi = (pagina) =>
  pagina.evaluate(() =>
    Array.from(document.querySelectorAll("[data-sonner-toast]")).map((t) => t.textContent?.trim()).join(" § "),
  );

try {
  // ═══ CASO 1: ACCOUNT NUOVO → PLANNER END-TO-END (con il banco che non
  // fa le transazioni, il salvataggio deve ricadere in locale DICENDOLO) ═══
  sezione("CASO 1 [UI]: account nuovo — duplica, ricaduta locale dichiarata, riapri");
  await apriStudio(paginaA);
  check(true, "alice apre il Planner Studio dal dashboard");
  check(
    (await paginaA.evaluate(() => document.body.dataset.auth)) === "1",
    "[UI] la pagina dichiara la sessione (data-auth=1): il cloud è il bersaglio",
  );
  await paginaA.waitForSelector('[data-testid="planner-duplicate-theme-studio"]', { timeout: 60_000 });
  await paginaA.locator('[data-testid="planner-duplicate-theme-studio"]').click();
  await paginaA.waitForSelector('[data-testid="planner-style-editor"]', { timeout: 30_000 });
  await paginaA.waitForTimeout(2500);
  const toast = await toastDi(paginaA);
  check(
    toast.includes("Salvato solo su questo dispositivo"),
    `[UI] la ricaduta locale DICHE il suo nome («${toast.split(" § ")[0]}»)`,
  );
  nota("le scritture via server rispondono 503 sul banco (getDbTx via WebSocket, drizzle-tx): la UI fa la ricaduta promessa");
  // la bozza in locale è COMPLETA (la stessa che andrebbe al cloud)
  const bozza = await paginaA.evaluate(() => {
    const grezzo = localStorage.getItem("immaginia.planner.styles.v1");
    if (!grezzo) return null;
    const libreria = JSON.parse(grezzo);
    return (libreria.styles ?? [])[0] ?? null;
  });
  check(
    !!bozza && !!bozza.id && !!bozza.palette && typeof bozza.revision === "number",
    `[UI] la bozza locale è uno stile completo (id ${bozza?.id?.slice(0, 13)}…)`,
  );
  // la semina fa ciò che il banco non può: la riga nel cloud, identica alla bozza
  await sqlFinto(
    `INSERT INTO "planner_style" ("id","userId","name","revision","style")
     VALUES ($1,$2,$3,$4,$5) ON CONFLICT ("id") DO NOTHING`,
    [bozza.id, ALICE, bozza.name, bozza.revision, JSON.stringify(bozza)],
  );
  check(
    Number((await sqlFinto(`SELECT count(*)::int AS n FROM "planner_style" WHERE "userId"=$1`, [ALICE]))[0]?.n) === 1,
    "[DB] lo stile è nel cloud (seminato identico alla bozza: la scrittura vera è in parte B)",
  );
  // RIAPRI: reload, riapri lo studio, la scheda c'è DALLE RIGHE DEL CLOUD
  await paginaA.reload({ waitUntil: "domcontentloaded" });
  await apriStudio(paginaA);
  await paginaA.waitForSelector('[data-testid="planner-saved-style"]', { timeout: 60_000 });
  check(
    (await paginaA.locator(`[data-testid="planner-saved-style"][data-style-id="${bozza.id}"]`).count()) === 1,
    "[UI] dopo reload lo stile si RIAPRE dal cloud (la scheda c'è)",
  );

  // ═══ CASO 2: LA GALLERIA COMMUNITY APRE (il 404 della lettera 289) ═══
  sezione("CASO 2 [API+UI]: la galleria community apre dal vivo");
  const PUB_ALICE = "pub-alice-119";
  await sqlFinto(
    `INSERT INTO "planner_style_publication"
       ("id","sourceStyleId","authorId","title","description","license","style",
        "snapshotRevision","revision","copyCount","favoriteCount","publishedAt","updatedAt")
     VALUES ($1,$2,$3,$4,'Il tema del collaudo voce 119','cc-by',$5,1,1,0,0,now(),now())
     ON CONFLICT ("id") DO NOTHING`,
    [PUB_ALICE, bozza.id, ALICE, bozza.name, JSON.stringify(bozza)],
  );
  const galleriaAnonima = await api(paginaAnonima, "GET", "/api/planner-styles/gallery");
  check(
    galleriaAnonima.status === 200,
    `[API] GET /gallery senza sessione → 200 (era 404: ${galleriaAnonima.status})`,
  );
  const ids = (galleriaAnonima.body?.data ?? []).map((c) => c.id);
  check(ids.includes(PUB_ALICE), "[API] la pubblicazione di alice è in galleria");
  const conSessione = await api(paginaB, "GET", "/api/planner-styles/gallery");
  check(conSessione.status === 200, `[API] GET /gallery con sessione → ${conSessione.status} (la join dei preferiti non cade)`);
  await apriStudio(paginaB);
  await paginaB.waitForSelector('[data-testid="planner-community-theme"]', { timeout: 60_000 });
  const cardAlice = paginaB.locator(`[data-testid="planner-community-theme"][data-publication-id="${PUB_ALICE}"]`);
  check((await cardAlice.count()) === 1, "[UI] bob vede la scheda di alice nel Planner Studio");
  const autore = await cardAlice.locator('[data-testid="planner-community-author"]').textContent().catch(() => "");
  check(String(autore).includes("Alice 119"), `[UI] la scheda dice chi ha pubblicato («${String(autore).trim()}»)`);
  const licenza = String(await cardAlice.locator('[data-testid="planner-community-license"]').textContent().catch(() => ""));
  check(licenza.length > 0, `[UI] la licenza è esposta sulla scheda («${licenza.trim()}»)`);

  // ═══ CASO 3: IL PREFERITO OTTIMISTICO TORNA INDIETRO (cloud assente) ═══
  sezione("CASO 3 [UI]: il rollback del preferito quando il cloud non arriva");
  await cardAlice.locator('[data-testid="planner-community-favorite"]').click();
  await paginaB.waitForTimeout(2500);
  const premuto = await cardAlice
    .locator('[data-testid="planner-community-favorite"]')
    .getAttribute("aria-pressed");
  check(String(premuto) === "false", `[UI] il preferito torna indietro (aria-pressed=${premuto})`);
  const conteggio = await sqlFinto(
    `SELECT "favoriteCount" FROM "planner_style_publication" WHERE "id"=$1`,
    [PUB_ALICE],
  );
  check(Number(conteggio[0]?.favoriteCount) === 0, `[DB] il contatore è rimasto a ${conteggio[0]?.favoriteCount}: niente mezzo preferito`);
  nota("il preferito VERO (200, contatore a 1, riga nella tabella) è in parte B, dove il banco fa le transazioni");

  // ═══ CASO 4: PRIVACY — LETTURE DI CHI NON HA DIRITTI ═══
  sezione("CASO 4 [API]: un account senza diritti fruga nelle cose di alice");
  await sqlFinto(
    `INSERT INTO "planner_style" ("id","userId","name","revision","style")
     VALUES ($1,$2,'Segreto di Alice',1,$3) ON CONFLICT ("id") DO NOTHING`,
    [STILE_PRIVATO, ALICE, JSON.stringify({ ...bozza, id: STILE_PRIVATO, name: "Segreto di Alice" })],
  );
  const revisionePrima = (await sqlFinto(`SELECT "revision" FROM "planner_style" WHERE "id"=$1`, [STILE_PRIVATO]))[0]?.revision;
  const lettura = await api(paginaB, "GET", `/api/planner-styles/${STILE_PRIVATO}`);
  check(lettura.status === 404, `[PRIVACY] bob legge lo stile privato di alice → ${lettura.status} (404: il database tace)`);
  const anonLettura = await api(paginaAnonima, "GET", `/api/planner-styles/${STILE_PRIVATO}`);
  check(anonLettura.status === 401, `[PRIVACY] anonimo legge uno stile privato → ${anonLettura.status} (401 atteso)`);
  const anonLista = await api(paginaAnonima, "GET", "/api/planner-styles");
  check(anonLista.status === 401, `[PRIVACY] anonimo elenca gli stili → ${anonLista.status} (401 atteso)`);
  const anonDettaglio = await api(paginaAnonima, "GET", `/api/planner-styles/gallery/${PUB_ALICE}`);
  check(anonDettaglio.status === 200, `[API] il dettaglio di una pubblicazione resta PUBBLICO per l'anonimo (${anonDettaglio.status})`);
  const listaBob = await api(paginaB, "GET", "/api/planner-styles");
  const idsBob = (listaBob.body?.data ?? []).map((s) => s.id);
  check(!idsBob.includes(STILE_PRIVATO) && !idsBob.includes(bozza.id),
    `[PRIVACY] la lista di bob non contiente nulla di alice (${idsBob.length} stili, tutti suoi)`);
  check(
    (await sqlFinto(`SELECT "revision" FROM "planner_style" WHERE "id"=$1`, [STILE_PRIVATO]))[0]?.revision === revisionePrima,
    "[DB] lo stile privato è intatto dopo i tentativi di lettura",
  );
  // la scrittura altrui (PATCH/DELETE con 404) è in parte B: qui il banco
  // risponderebbe 503 PRIMA dei diritti, e non sarebbe la misura del prodotto.

  // ═══ CASO 5: DATI PRE-MIGRAZIONE ═══
  sezione("CASO 5 [DB]: righe con la forma VECCHIA (senza colonne 0019)");
  await sqlFinto(
    `INSERT INTO "planner_style" ("id","userId","name","revision","style","createdAt","updatedAt")
     VALUES ($1,$2,'Tema Pre-Migrazione',3,$3,now() - interval '40 days',now() - interval '40 days')
     ON CONFLICT ("id") DO NOTHING`,
    [STILE_VECCHIO, VECCHIO, JSON.stringify({ ...bozza, id: STILE_VECCHIO, name: "Tema Pre-Migrazione" })],
  );
  await sqlFinto(
    `INSERT INTO "planner_style_publication"
       ("id","sourceStyleId","authorId","title","description","license","style",
        "snapshotRevision","revision","copyCount","favoriteCount","publishedAt","updatedAt")
     VALUES ($1,$2,$3,'Tema del 2025',null,'non-dichiarata',$4,1,1,2,0,
             now() - interval '39 days', now() - interval '39 days')
     ON CONFLICT ("id") DO NOTHING`,
    [PUB_VECCHIO, STILE_VECCHIO, VECCHIO, JSON.stringify({ ...bozza, id: STILE_VECCHIO, name: "Tema Pre-Migrazione" })],
  );
  const listaVecchio = await api(paginaV, "GET", "/api/planner-styles");
  const trovato = (listaVecchio.body?.data ?? []).find((s) => s.id === STILE_VECCHIO);
  check(!!trovato, "[API] il vecchio account ritrova il suo stile pre-migrazione");
  check(trovato && trovato.sourcePublicationId == null,
    "[API] la provenienza della riga vecchia è null e il codice nuovo non cade");
  const galleriaConVecchio = await api(paginaAnonima, "GET", "/api/planner-styles/gallery");
  const schedaVecchia = (galleriaConVecchio.body?.data ?? []).find((c) => c.id === PUB_VECCHIO);
  check(!!schedaVecchia, "[API] la galleria mostra la pubblicazione pre-migrazione senza 500");
  const dettaglioVecchio = await api(paginaAnonima, "GET", `/api/planner-styles/gallery/${PUB_VECCHIO}`);
  check(dettaglioVecchio.status === 200, `[API] il dettaglio della scheda vecchia → ${dettaglioVecchio.status}`);
  await apriStudio(paginaV);
  await paginaV.waitForSelector('[data-testid="planner-saved-style"]', { timeout: 60_000 });
  check(
    (await paginaV.locator(`[data-testid="planner-saved-style"][data-style-id="${STILE_VECCHIO}"]`).count()) === 1,
    "[UI] il vecchio account vede la sua scheda nel Planner Studio",
  );
} catch (errore) {
  ko.push(`errore non atteso: ${errore.message}`);
  console.error("💥", errore);
}

console.log("\n════════ RIEPILOGO VOCE 119 (parte viva) ════════");
console.log(`✅ passati: ${ok.length}`);
console.log(`❌ falliti: ${ko.length}`);
for (const f of ko) console.log("   ❌", f);
for (const n of note) console.log("   ℹ️ ", n);
await browser.close();
process.exit(ko.length ? 1 : 0);
