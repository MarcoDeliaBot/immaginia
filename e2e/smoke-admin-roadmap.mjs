// Verifica il wiring del pulsante "Pubblica sulla roadmap" nel pannello admin
// ticket, SENZA toccare il DB reale: intercettiamo le API admin con Playwright.
// Testiamo: render autorizzato, promozione (PATCH roadmapPublic+roadmapStatus),
// comparsa del select stato e cambio stato (PATCH roadmapStatus).
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";

const errors = [];
const patches = [];
const b = await chromium.launch(launchOptions);
const p = await b.newPage();
const noise = (s) => /Failed to load resource|ERR_TUNNEL|401|403|net::/.test(s);
p.on("console", (m) => { if (m.type() === "error" && !noise(m.text())) errors.push(m.text()); });
p.on("pageerror", (e) => errors.push(String(e)));

let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };

// stato del ticket finto, mutato dai PATCH
let ticket = {
  id: "tkt_test_1", userId: null, email: null, userEmail: "utente@example.com",
  userName: "Utente Test", subject: "Vorrei esportare in SVG animato",
  category: "suggerimento", status: "aperto", priority: "media", source: "app",
  refId: null, assigneeId: null, messageCount: 1,
  roadmapPublic: false, roadmapStatus: null,
  createdAt: new Date(0).toISOString(), updatedAt: new Date(0).toISOString(),
};

try {
  // Lista ticket (GET) → autorizza e popola la coda
  await p.route("**/api/admin/tickets", (route) => {
    if (route.request().method() === "GET") {
      return route.fulfill({ json: { ok: true, data: [ticket] } });
    }
    return route.continue();
  });
  // Singolo ticket: GET (dettaglio) e PATCH (promozione/stato)
  await p.route("**/api/admin/tickets/*", (route) => {
    const req = route.request();
    if (req.url().endsWith("/messages")) {
      return route.fulfill({ json: { data: ticket, messages: [] } });
    }
    if (req.method() === "PATCH") {
      const body = JSON.parse(req.postData() || "{}");
      patches.push(body);
      ticket = { ...ticket, ...body, updatedAt: new Date(0).toISOString() };
      return route.fulfill({ json: { data: ticket } });
    }
    // GET dettaglio
    return route.fulfill({ json: { data: ticket, messages: [] } });
  });

  await p.goto(`${BASE_URL}/admin/tickets`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await p.waitForSelector('[data-testid="admin-ticket-row"]', { timeout: 20000 });
  check(true, "coda autorizzata e ticket in lista");

  // apri il ticket
  await p.locator('[data-testid="admin-ticket-row"]').first().click();
  await p.waitForSelector('[data-testid="admin-ticket-roadmap-toggle"]', { timeout: 15000 });
  const toggleLabel1 = await p.locator('[data-testid="admin-ticket-roadmap-toggle"]').innerText();
  check(/Pubblica sulla roadmap/i.test(toggleLabel1), `pulsante mostra "Pubblica sulla roadmap" (era: ${toggleLabel1})`);

  // ⚠️ SENZA TITOLO PUBBLICO NON SI PUBBLICA (2/8, voce 8).
  // Fino al 2/8 questa prova premeva il pulsante e basta, e infatti e' andata
  // rossa appena la regola e' entrata: la roadmap mostrava il `subject` scritto
  // dall'utente, quindi bastava promuovere un ticket con un insulto nell'oggetto
  // per metterlo sul sito. Il pulsante ora resta spento finche' l'admin non
  // riscrive il titolo — e questa e' la verifica che lo prova.
  check(
    await p.locator('[data-testid="admin-ticket-roadmap-toggle"]').isDisabled(),
    "⚠️ senza titolo pubblico il pulsante «Pubblica» e' spento",
  );

  await p.locator('[data-testid="admin-ticket-roadmap-titolo"]').fill("Esporta in SVG");
  await p.locator('[data-testid="admin-ticket-roadmap-titolo"]').blur();
  await p.waitForTimeout(400);
  const titoloPatch = patches[patches.length - 1];
  check(
    titoloPatch?.roadmapTitolo === "Esporta in SVG",
    `il titolo pubblico arriva al server: ${JSON.stringify(titoloPatch)}`,
  );

  // promuovi
  await p.locator('[data-testid="admin-ticket-roadmap-toggle"]').click();
  await p.waitForSelector('[data-testid="admin-ticket-roadmap-status"]', { timeout: 15000 });
  const promote = patches[patches.length - 1];
  check(promote?.roadmapPublic === true && promote?.roadmapStatus === "proposto",
    `PATCH promozione corretto: ${JSON.stringify(promote)}`);

  // il pulsante ora deve dire "Rimuovi dalla roadmap" e comparire il select stato
  const toggleLabel2 = await p.locator('[data-testid="admin-ticket-roadmap-toggle"]').innerText();
  check(/Rimuovi dalla roadmap/i.test(toggleLabel2), `pulsante ora "Rimuovi dalla roadmap" (è: ${toggleLabel2})`);

  // cambia lo stato mostrato → "in-arrivo"
  await p.locator('[data-testid="admin-ticket-roadmap-status"]').selectOption("in-arrivo");
  await p.waitForTimeout(400);
  const statusPatch = patches[patches.length - 1];
  check(statusPatch?.roadmapStatus === "in-arrivo",
    `PATCH stato corretto: ${JSON.stringify(statusPatch)}`);

  check(errors.length === 0, `nessun errore JS (trovati: ${errors.length})`);
  if (errors.length) console.log("ERRORI:", errors.slice(0, 4).join("\n"));
} catch (e) { check(false, "eccezione: " + String(e)); }
finally { await b.close(); }

console.log(ok ? "\n✅ ADMIN ROADMAP SMOKE OK" : "\n❌ ADMIN ROADMAP SMOKE FALLITO");
process.exit(ok ? 0 : 1);
