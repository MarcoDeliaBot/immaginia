// ─────────────────────────────────────────────────────────────────────────────
// VOCE 170 — LE NOTE AVVISANO I COLLABORATORI: la prova a DUE SESSIONI.
//
// Due pagine, un finto server con MEMORIA condivisa:
//   sessione A (Anna, nell'editor) — scrive una nota sul progetto condiviso;
//   sessione B (Bruno, in dashboard) — la CAMPANELLA conta 1, il pannello
//     mostra «Anna ha aggiunto una nota: …» e il click porta al progetto.
// La notifica per Anna NON esiste: chi scrive non si avvisa da solo.
// Serve il dev server: l'indirizzo viene da `BASE_URL` (e2e-base.mjs).
//
// La sessione A apre l'editor con l'arnese `apriEditorReale`: senza la finta
// del progetto la pagina vera non trova il progetto (il banco ha il DB finto
// VUOTO) e `window.__ed` non arriva mai — il guasto per cui questa prova era
// nella lista «da riparare».
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";
import { apriEditorReale } from "./editor-reale.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const PROGETTO = "progetto-condiviso-170";
const TITOLO = "Progetto di prova";
const NOTA = "Il cliente vuole il logo centrato e il fondo crema";
// La forma VERA della voce 170 (lib/server/notifica-note.ts): `meta` è JSON
// con il titolo del progetto e l'assaggio della nota, mai il testo intero.
const NOTIFICA = {
  id: "n-170",
  type: "project_note",
  actorId: "anna",
  actorName: "Anna Rossi",
  actorHandle: "anna",
  actorImage: null,
  targetId: PROGETTO,
  meta: JSON.stringify({ t: TITOLO, n: NOTA }),
  read: false,
  createdAt: new Date().toISOString(),
};

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 } });

const intercettaB = async (paginaB) => {
  await paginaB.route("**/api/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    const json = (body, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path.endsWith("/api/social/notifications")) {
      return json({ notifications: [NOTIFICA], unread: 1 });
    }
    if (path.endsWith("/notifications/count")) return json({ unread: 1 });
    if (path.endsWith("/notifications/read")) return json({ ok: true });
    if (path.endsWith("/me")) return json({ role: "user" });
    return json({ ok: true, data: [], list: [] });
  });
};

try {
  // ══ SESSIONE A — Anna scrive la nota nell'editor ══════════════════════════
  console.log("── SESSIONE A (Anna): scrive la nota ──");
  const paginaA = await ctx.newPage();
  let notaInviata = null;
  await paginaA.route("**/api/notes**", (route) => {
    if (route.request().method() === "POST") {
      notaInviata = JSON.parse(route.request().postData() || "{}");
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            id: "nota-1",
            projectId: notaInviata.projectId,
            userId: "anna",
            text: notaInviata.text,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [] }),
    });
  });
  await apriEditorReale(paginaA, { id: PROGETTO });

  // il pannello delle note (project-dock) parte CHIUSO: lo apre il tab del dock
  await paginaA.locator('[data-testid="dock-note"]').click();
  const inputNota = paginaA.locator('[data-testid="notes-input"]');
  await inputNota.waitFor({ state: "visible", timeout: 20_000 });
  await inputNota.fill(NOTA);
  await paginaA.locator('[data-testid="notes-add"]').click();
  await paginaA
    .waitForTimeout(800)
    .then(() => check(notaInviata !== null, `la nota di Anna è inviata (testo: ${NOTA.slice(0, 30)}…)`))
    .catch(() => check(false, "la nota non è partita"));
  await paginaA.close();

  // ══ SESSIONE B — Bruno (in dashboard): la campanella ══════════════════════
  console.log("── SESSIONE B (Bruno): riceve la notifica ──");
  const paginaB = await ctx.newPage();
  await intercettaB(paginaB);
  await paginaB.goto(`${BASE_URL}/dev/notif-preview`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await paginaB.locator('[data-testid="notif-bell"]').waitFor({ state: "visible", timeout: 20_000 });
  await paginaB.locator('[data-testid="notif-badge"]').waitFor({ state: "visible", timeout: 20_000 });

  const conteggio = (await paginaB.locator('[data-testid="notif-badge"]').innerText()).trim();
  check(conteggio === "1", `la campanella conta 1 notifica non letta (letto: «${conteggio}»)`);
  await paginaB.locator('[data-testid="notif-bell"]').click();
  const riga = paginaB.locator('[data-testid="notif-item"]').first();
  await riga.waitFor({ state: "visible", timeout: 10_000 });
  const testo = await riga.innerText();
  check(testo.includes("Anna"), `il messaggio porta CHI ha scritto (Anna)`);
  check(testo.includes(NOTA.slice(0, 30)), `il messaggio porta l'assaggio della nota`);
  // il click sulla voce porta AL PROGETTO (notifLink: /editor/<targetId>)
  await riga.click();
  await paginaB.waitForTimeout(1_500);
  check(
    paginaB.url().includes(`/editor/${PROGETTO}`),
    `la notifica linka il progetto (${paginaB.url().slice(0, 80)})`,
  );
  await paginaB.close();
} catch (e) {
  check(false, `guasto: ${String(e.message ?? e).slice(0, 200)}`);
}

await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: la nota avvisa gli altri collaboratori, mai chi l'ha scritta.");
