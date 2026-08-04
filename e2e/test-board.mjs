// Bacheca di progetto (25/7): Kanban, ruoli, revisione e approvazioni.
// API mockate: si verifica il comportamento della bacheca e che cosa manda al
// server. Le regole di permesso hanno già i loro test unitari
// (tests/project-workflow.test.ts): qui conta che l'interfaccia NON offra
// scorciatoie che il server rifiuterebbe.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

// Stato del finto server: la bacheca lo rilegge dopo ogni spostamento.
// ⚠️ `p3` PARTE DA «CONTROLLO TESTI» dal 4/8, e non e' un dettaglio del finto
// server: e' il flusso vero. Da `revisione` un approvatore non approva piu' —
// il testo non e' ancora passato dal controllo. Questa riga diceva `revisione`,
// e la prova «l'approvatore vede il passaggio ad Approvato» e' diventata rossa
// per il motivo giusto: descriveva il flusso di ieri.
let stage = { p1: "lavorazione", p2: "revisione", p3: "controlloTesti" };
const ROLES = { p1: "owner", p2: "editor", p3: "approver" };
// ⚠️ QUESTA E' UNA COPIA A MANO DELLE REGOLE VERE, e va tenuta allineata a
// `src/lib/project-workflow.ts`. Il 4/8, aggiungendo la colonna «Controllo
// testi», questo blocco diceva ancora che da `revisione` si va dritti in
// `approvato`: una suite che finge regole diverse da quelle del prodotto passa
// e non prova niente. Se cambi le transizioni la', cambiale anche qui.
const NEXT = {
  owner: { bozza: ["lavorazione"], lavorazione: ["bozza", "revisione"], revisione: ["lavorazione", "controlloTesti"], controlloTesti: ["lavorazione", "approvato"], approvato: ["lavorazione"] },
  editor: { bozza: ["lavorazione"], lavorazione: ["bozza", "revisione"], revisione: ["lavorazione", "controlloTesti"], controlloTesti: ["lavorazione"], approvato: [] },
  approver: { bozza: [], lavorazione: [], revisione: [], controlloTesti: ["approvato"], approvato: ["lavorazione"] },
  commenter: { bozza: [], lavorazione: [], revisione: [], controlloTesti: [], approvato: [] },
};
const LABELS = { bozza: "Bozza", lavorazione: "In lavorazione", revisione: "In revisione", controlloTesti: "Controllo testi", approvato: "Approvato" };
// ⚠️ Le colonne che il finto server SERVE. Senza «controlloTesti» qui, un
// progetto che sta in quella colonna non compare da nessuna parte — e la prova
// dell'approvatore falliva cercando un pulsante su una scheda invisibile.
const STAGES = ["bozza", "lavorazione", "revisione", "controlloTesti", "approvato"];

let moved = [];
let members = [{ userId: "u9", role: "editor", name: "Giulia", email: "giulia@esempio.it", handle: null }];

const boardPayload = () => ({
  ok: true,
  stages: STAGES,
  columns: STAGES.map((s) => ({
    stage: s,
    label: LABELS[s],
    projects: Object.entries(stage)
      .filter(([, value]) => value === s)
      .map(([id]) => ({
        id,
        name: `Progetto ${id.toUpperCase()}`,
        stage: s,
        updatedAt: "2026-07-25T10:00:00Z",
        role: ROLES[id],
        canMoveTo: NEXT[ROLES[id]][s],
      })),
  })),
});

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: { width: 1500, height: 1200 } });
// La lingua va fissata: su una macchina con browser inglese l'interfaccia
// parla inglese e un controllo sul testo italiano fallisce senza che ci sia
// alcun difetto. È il motivo per cui anche test-mobile-recovery lo fa.
await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});
const page = await context.newPage();

await page.route("**/api/team/**", async (route) => {
  const url = new URL(route.request().url());
  const method = route.request().method();
  const json = (body, status = 200) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

  if (url.pathname.endsWith("/api/team/board")) return json(boardPayload());

  const move = url.pathname.match(/\/api\/team\/board\/(\w+)$/);
  if (move && method === "POST") {
    const id = move[1];
    const body = JSON.parse(route.request().postData() || "{}");
    if (!NEXT[ROLES[id]][stage[id]].includes(body.stage)) {
      return json({ ok: false, error: "Serve il ruolo Approvatore o Proprietario." }, 403);
    }
    moved.push({ id, stage: body.stage });
    stage[id] = body.stage;
    return json({ ok: true, stage: body.stage });
  }

  const remove = url.pathname.match(/\/api\/team\/(\w+)\/members\/(\w+)$/);
  if (remove && method === "DELETE") {
    members = members.filter((m) => m.userId !== remove[2]);
    return json({ ok: true, members });
  }

  const team = url.pathname.match(/\/api\/team\/(\w+)\/members$/);
  if (team) {
    if (method === "POST") {
      const body = JSON.parse(route.request().postData() || "{}");
      if (!body.email.includes("@")) return json({ ok: false, error: "Email non valida." }, 400);
      if (body.email === "assente@esempio.it") {
        return json({ ok: false, error: "Nessun account con questa email. Chiedi alla persona di registrarsi, poi riprova." }, 404);
      }
      members = [...members, { userId: "u10", role: body.role, name: null, email: body.email, handle: null }];
      return json({ ok: true, members });
    }
    const id = team[1];
    return json({
      ok: true,
      myRole: ROLES[id],
      canManage: ROLES[id] === "owner",
      roles: ["approver", "editor", "commenter"],
      members,
    });
  }
  return json({ ok: true });
});

try {
  await page.goto(`${BASE_URL}/dev/board-preview`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForSelector('[data-testid="board"]', { timeout: 20_000 });
  // La bacheca compare subito, le colonne dopo la risposta: si aspetta il
  // contenuto caricato, altrimenti su una macchina lenta si misura il momento
  // sbagliato invece di un difetto.
  await page.waitForSelector(
    '[data-testid="board-column-bozza"], [data-testid="board-empty-all"]',
    { timeout: 20_000 },
  );
  pass("la bacheca si apre");

  // ── 1. Tutte e quattro le colonne, comprese le vuote ──
  for (const s of STAGES) {
    check(
      (await page.locator(`[data-testid="board-column-${s}"]`).count()) === 1,
      `la colonna «${LABELS[s]}» è presente anche se vuota`,
    );
  }
  check(
    (await page.textContent('[data-testid="board-count-bozza"]')) === "0",
    "una colonna vuota mostra zero, non sparisce",
  );

  // ── 2. Il ruolo è visibile su ogni scheda: si capisce cosa si può fare ──
  // Il dizionario si carica dopo il mount: prima che arrivi, l'etichetta è
  // ancora quella di ripiego. Si aspetta il testo tradotto, altrimenti si
  // misura il momento sbagliato (gotcha noto del progetto, CLAUDE.md).
  const roleLocalized = await page
    .waitForFunction(
      () =>
        (document.querySelector('[data-testid="board-role-p2"]')?.textContent || "").includes(
          "Redattore",
        ),
      { timeout: 20_000 },
    )
    .then(() => true)
    .catch(() => false);
  check(roleLocalized, "ogni scheda dichiara il ruolo di chi guarda");

  // ── 3. Il redattore NON vede il pulsante «Approva» ──
  check(
    (await page.locator('[data-testid="board-move-p2-approvato"]').count()) === 0,
    "il redattore non trova nemmeno il pulsante per approvare",
  );
  check(
    (await page.locator('[data-testid="board-move-p2-lavorazione"]').count()) === 1,
    "il redattore può però rimandare indietro il lavoro",
  );

  // ── 4. L'approvatore sì ──
  check(
    (await page.locator('[data-testid="board-move-p3-approvato"]').count()) === 1,
    "l'approvatore vede il passaggio ad Approvato",
  );

  // ── 5. Da «bozza» non si salta ad approvato: il salto non esiste proprio ──
  check(
    (await page.locator('[data-testid="board-move-p1-approvato"]').count()) === 0,
    "da «In lavorazione» non compare la scorciatoia all'approvazione",
  );

  // ── 6. Spostamento vero ──
  await page.click('[data-testid="board-move-p3-approvato"]');
  await page.waitForSelector('[data-testid="board-card-p3"]', { timeout: 10_000 });
  await page.waitForFunction(
    () => !!document.querySelector('[data-testid="board-column-approvato"] [data-testid="board-card-p3"]'),
    { timeout: 10_000 },
  );
  check(moved.length === 1 && moved[0].stage === "approvato", "lo spostamento arriva al server una volta sola");
  pass("dopo l'approvazione la scheda è nella colonna Approvato");

  // ── 7. Il rifiuto del server si legge, non si indovina ──
  await page.route("**/api/team/board/p1", (route) =>
    route.fulfill({
      status: 403,
      contentType: "application/json",
      body: JSON.stringify({ ok: false, error: "Serve un ruolo che possa modificare il progetto." }),
    }),
  );
  await page.click('[data-testid="board-move-p1-revisione"]');
  await page.waitForSelector('[data-testid="board-error"]', { timeout: 10_000 });
  check(
    (await page.textContent('[data-testid="board-error"]')).includes("ruolo"),
    "il motivo del rifiuto arriva dal server e viene mostrato per intero",
  );
  await page.unroute("**/api/team/board/p1");

  // ── 8. Pannello team ──
  await page.click('[data-testid="board-team-p1"]');
  await page.waitForSelector('[data-testid="board-team-panel"]', { timeout: 10_000 });
  // Il pannello compare subito e si riempie quando la risposta arriva: si
  // aspetta il contenuto, non il contenitore.
  await page.waitForSelector('[data-testid="board-member-u9"]', { timeout: 10_000 });
  pass("il pannello elenca i membri del progetto");
  await page.waitForSelector('[data-testid="board-invite-send"]', { timeout: 10_000 });
  pass("il proprietario può invitare");
  // Il ruolo «Proprietario» non è assegnabile dal menu: la proprietà non si regala.
  const roleOptions = await page.locator('[data-testid="board-invite-role"] option').allTextContents();
  check(
    !roleOptions.some((label) => label.includes("Proprietario")),
    "fra i ruoli invitabili non c'è Proprietario",
  );

  // ── 9. Invito a chi non ha un account: si dice com'è, non si finge ──
  await page.fill('[data-testid="board-invite-email"]', "assente@esempio.it");
  await page.click('[data-testid="board-invite-send"]');
  await page.waitForSelector('[data-testid="board-team-message"]', { timeout: 10_000 });
  check(
    (await page.textContent('[data-testid="board-team-message"]')).includes("registrarsi"),
    "se la persona non ha un account lo dice chiaramente, senza inventare un invito",
  );

  // ── 10. Invito riuscito ──
  await page.fill('[data-testid="board-invite-email"]', "nuovo@esempio.it");
  await page.click('[data-testid="board-invite-send"]');
  await page.waitForSelector('[data-testid="board-member-u10"]', { timeout: 10_000 });
  pass("il nuovo membro compare subito nell'elenco");

  // ── 11. Rimozione ──
  await page.click('[data-testid="board-member-remove-u9"]');
  await page.waitForFunction(
    () => !document.querySelector('[data-testid="board-member-u9"]'),
    { timeout: 10_000 },
  );
  pass("un membro si rimuove e l'elenco si aggiorna");

  // ── 12. Testi leggibili: la regola del progetto, verificata ──
  const smallest = await page.evaluate(() => {
    const nodes = Array.from(
      document.querySelectorAll('[data-testid="board"] button, [data-testid="board"] p, [data-testid="board"] span, [data-testid="board"] a'),
    ).filter((node) => (node.textContent || "").trim().length > 0);
    return Math.min(...nodes.map((node) => parseFloat(getComputedStyle(node).fontSize)));
  });
  check(smallest >= 13, `nessun micro-testo nella bacheca (minimo ${smallest}px)`);

  // ── 13. Una risposta di forma inattesa non deve svuotare la pagina ──
  const oddPage = await context.newPage();
  await oddPage.route("**/api/team/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) }),
  );
  await oddPage.goto(`${BASE_URL}/dev/board-preview`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await oddPage.waitForSelector('[data-testid="board"]', { timeout: 20_000 });
  await oddPage.waitForSelector('[data-testid="board-empty-all"]', { timeout: 20_000 });
  pass("con una risposta senza colonne la bacheca resta in piedi e lo dice");
  await oddPage.close();
} catch (error) {
  fail(`eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) {
  console.log("FALLITI:", ko.join(" | "));
  process.exit(1);
}
