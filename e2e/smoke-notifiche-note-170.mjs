// ─────────────────────────────────────────────────────────────────────────────
// VOCE 170 — NOTIFICHE SULLE NOTE, LA PROVA A DUE SESSIONI.
//
// Bruno (collaboratore) scrive una nota nel progetto condiviso di Anna:
// la campanella di Anna si accende con la riga giusta e il click porta al
// progetto; la campanella di Bruno resta muta; il progetto solitario non
// spiega niente a nessuno.
//
// ── COSA È VERO E COSA È FINTO ──
// Vero: la CAMPANELLA (NotificationBell vera, in /dev/notif-preview) — il
// badge, il pannello, il testo composto col dizionario, il link.
// Finto: il servitore, impersonato con `route` condivise fra i due contesti
// (lo stato vive nel processo Node, come in smoke-collab-due-sessioni). La
// scrittura della nota replica il CONTRATTO della rotta vera — avviso per
// ogni altro collaboratore, meta JSON con titolo e primi 80 caratteri —
// contratto provato per intero nelle unitarie `notifiche-note`.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

const PROGETTO_ID = "p-170";
const PROGETTO_TITOLO = "Volantino saga";
const PROGETTO_SOLO = "p-solo-170";
const NOTA_LUNGA =
  "Il cliente vuole vederlo quadrato e con la nuova immagine di sfondo, " +
  "risposta entro venerdì, poi facciamo la versione per il social: " +
  "QUESTA PARTE NON DEVE COMPARIRE NESSUNA PARTE";

const Notifica = (userId, actor, testo) => ({
  id: `n-${userId}-${Math.random().toString(36).slice(2, 8)}`,
  type: "project_note",
  targetId: PROGETTO_ID,
  meta: JSON.stringify({
    t: PROGETTO_TITOLO,
    n: testo.replace(/\s+/g, " ").trim().slice(0, 79) + "…",
  }),
  read: false,
  createdAt: new Date().toISOString(),
  actorName: actor.name,
  actorHandle: actor.handle,
  actorImage: null,
});

const UTENTI = {
  anna: { id: "anna", name: "Anna", handle: "anna", email: "anna@x.it" },
  bruno: { id: "bruno", name: "Bruno", handle: "bruno", email: "bruno@x.it" },
};
// i collaboratori del progetto condiviso: proprietaria + membro
const COLLABORATORI = {
  [PROGETTO_ID]: ["anna", "bruno"],
  [PROGETTO_SOLO]: ["anna"],
};
const notifiche = new Map(); // userId → righe
const leggi = (userId) => notifiche.get(userId) ?? [];
const avvisaAltri = (projectId, autoreId, testo) => {
  const per = COLLABORATORI[projectId] ?? [];
  let create = 0;
  for (const id of per) {
    if (id === autoreId) continue; // mai l'autore
    const lista = notifiche.get(id) ?? [];
    lista.push(Notifica(id, UTENTI[autoreId], testo));
    notifiche.set(id, lista);
    create += 1;
  }
  return create;
};

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch(launchOptions);
const errori = [];

// le rotte finte si registrano per CONTESTO: valgono per la pagina e per i
// suoi spostamenti (il click sulla notifica porta a /editor/<id>).
const attiva = (ctx, utente) => {
  ctx.route("**/api/auth/session**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        user: { id: utente.id, name: utente.name, email: utente.email },
        expires: "2999-01-01T00:00:00Z",
      }),
    }),
  );
  ctx.route("**/api/social/notifications/count", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ unread: leggi(utente.id).filter((n) => !n.read).length }),
    }),
  );
  ctx.route("**/api/social/notifications/read", (r) => {
    leggi(utente.id).forEach((n) => (n.read = true));
    r.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  });
  ctx.route("**/api/social/notifications", (r) => {
    const righe = leggi(utente.id);
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ notifications: righe, unread: righe.filter((n) => !n.read).length }),
    });
  });
  // la rotta delle note: registra l'avviso come farebbe il servitore vero
  ctx.route("**/api/notes", async (r) => {
    const req = r.request();
    if (req.method() !== "POST") {
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [] }) });
    }
    const corpo = JSON.parse(req.postData() || "{}");
    const create = avvisaAltri(corpo.projectId, utente.id, String(corpo.text ?? ""));
    return r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { id: "nota-finta", userId: utente.id, text: corpo.text }, avvisi: create }),
    });
  });
  // il click sulla notifica naviga verso il progetto: basta l'URL, niente render
  ctx.route("**/editor/**", (r) =>
    r.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>editor</title>" }),
  );
};

try {
  // ── le due sessioni ──
  const ctxBruno = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  await ctxBruno.addInitScript(() => {
    try { localStorage.setItem("immaginia.lang", "it"); } catch {}
  });
  await attiva(ctxBruno, UTENTI.bruno);
  const pgBruno = await ctxBruno.newPage();
  pgBruno.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));

  const ctxAnna = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  await ctxAnna.addInitScript(() => {
    try { localStorage.setItem("immaginia.lang", "it"); } catch {}
  });
  await attiva(ctxAnna, UTENTI.anna);
  const pgAnna = await ctxAnna.newPage();
  pgAnna.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));

  // ── 1. la campanella di Anna nasce muta ──
  await pgAnna.goto(`${BASE_URL}/dev/notif-preview`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pgAnna.waitForSelector('[data-testid="notif-bell"]', { timeout: 30_000 });
  await pgAnna.waitForTimeout(600);
  check(
    (await pgAnna.locator('[data-testid="notif-badge"]').count()) === 0,
    "prima della nota la campanella di Anna è muta",
  );

  // ── 2. Bruno scrive una nota LUNGA nel progetto condiviso ──
  await pgBruno.goto(`${BASE_URL}/dev/notif-preview`, { waitUntil: "domcontentloaded" });
  await pgBruno.waitForSelector('[data-testid="notif-bell"]', { timeout: 30_000 });
  const esito = await pgBruno.evaluate(async (testo) => {
    const r = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId: "p-170", text: testo }),
    });
    return r.json();
  }, NOTA_LUNGA);
  check(esito?.avvisi === 1, `una nota → un solo avviso (gli altri collaboratori: ${esito?.avvisi})`);
  check(leggi("bruno").length === 0, "chi ha scritto la nota non riceve niente");

  // ── 3. progetto solitario: la proprietaria scrive, nessuno riceve ──
  const esitoSolo = await pgAnna.evaluate(async (testo) => {
    const r = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId: "p-solo-170", text: testo }),
    });
    return r.json();
  }, "nota in solitaria");
  check(esitoSolo?.avvisi === 0, "progetto solitario → zero avvisi");
  check(leggi("bruno").length === 0 && leggi("anna").length === 1, "i conti tornano: 1 solo avviso in tutto");

  // ── 4. la campanella di Anna si accende con la riga giusta ──
  await pgAnna.waitForTimeout(400);
  await pgAnna.locator('[data-testid="notif-bell"]').click();
  await pgAnna.waitForSelector('[data-testid="notif-panel"]', { timeout: 10_000 });
  const riga = pgAnna.locator('[data-testid="notif-item"]').first();
  await riga.waitFor({ timeout: 10_000 });
  const testo = (await riga.textContent()) || "";
  check(testo.includes("Bruno"), `la riga dice chi ha scritto (${testo.slice(0, 40)}…)`);
  check(testo.includes("ha aggiunto una nota a"), "la riga dice che è una nota");
  check(testo.includes(PROGETTO_TITOLO), `la riga dice il progetto (${PROGETTO_TITOLO})`);
  const assaggio = NOTA_LUNGA.slice(0, 79);
  check(testo.includes(assaggio.slice(0, 40)), "la riga porta l'inizio della nota");
  check(
    !testo.includes("QUESTA PARTE NON DEVE COMPARIRE"),
    "il testo INTERO della nota non c'è: solo i primi 80 caratteri",
  );

  // ── 5. il click porta al progetto ──
  await Promise.all([
    pgAnna.waitForURL("**/editor/p-170", { timeout: 10_000 }),
    riga.click(),
  ]);
  check(
    pgAnna.url().endsWith("/editor/p-170"),
    `il click porta al progetto (${pgAnna.url()})`,
  );

  check(errori.length === 0, `nessun pageerror (${errori.join(" | ") || "nessuno"})`);

  console.log(fallite.length ? "\n❌ NOTIFICHE NOTE FALLITO" : "\n✅ NOTIFICHE NOTE OK");
} catch (e) {
  console.log("ERRORE:", String(e).slice(0, 300));
  fallite.push("errore");
}
await browser.close();
process.exit(fallite.length ? 1 : 0);
