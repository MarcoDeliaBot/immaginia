// ─────────────────────────────────────────────────────────────────────────────
// SOLO IL SUPERUSER APRE IL PANNELLO (voce 157, 17/8)
//
// Marco, il 16/8: «Solo il super user deve avere accesso al pannello di
// controllo /Admin.»
//
// ── COSA MISURA QUESTA PROVA, E COSA NO ──
// Misura il verso NEGATIVO, che e' quello che conta: che un utente col ruolo
// `admin` **non entri**, **non veda un dato** e **non trovi la porta** nel
// menu. Ogni controllo negativo qui dentro e' accompagnato dal suo CONTROLLO
// POSITIVO col ruolo `superuser`: senza, una prova del genere resterebbe verde
// anche se il pannello sparisse per tutti, o se il selettore fosse sbagliato —
// cioe' sarebbe verde per il motivo sbagliato (la lezione del 27/7).
//
// ⚠️ IL FINTO PERMESSO DEL MOCK E' VOLUTO. Il gestore qui sotto autorizza i
// dati a chiunque si dichiari `admin` o `superuser`: e' la regola che il server
// applicava DAVVERO fino al 16/8. Se il pannello tornasse a fidarsi del ruolo
// `admin`, i dati sarebbero li' pronti e la prova diventerebbe rossa. Un mock
// che rifiutasse l'admin renderebbe questa suite verde per costruzione, senza
// provare niente.
//
// ⚠️ QUELLO CHE QUI NON SI PUO' PROVARE e' la meta' server: senza database
// raggiungibile su questo computer nessuna sessione ha un ruolo vero. Il
// cancello delle rotte e la chiusura della pagina a monte sono provati in
// `tests/solo-superuser.test.ts`, che vieta la regola duplicata e verifica la
// tabella delle decisioni.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const check = (cond, m) => {
  if (cond) {
    ok.push(m);
    console.log("  ✅", m);
  } else {
    ko.push(m);
    console.log("  ❌", m);
  }
};

const browser = await chromium.launch(launchOptions);

/** Due utenti veri quanto basta: se un admin li vede, ha visto delle email. */
const UTENTI = [
  { id: "u1", name: "Marco", email: "marco.delia@gmail.com", createdAt: "2026-07-19T08:00:00Z", role: "superuser", projects: 31 },
  { id: "u2", name: "Vicedirettore", email: "vice.segreto@immaginia.test", createdAt: "2026-07-19T08:00:00Z", role: "admin", projects: 4 },
];

const json = (body, status = 200) => (r) =>
  r.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

const mockAdmin = (page, ruolo) =>
  page.route("**/api/admin/**", (r) => {
    const url = new URL(r.request().url());
    const p = url.pathname;
    if (p.endsWith("/me")) return json({ role: ruolo })(r);
    if (p.endsWith("/whoami"))
      return json({ ok: true, loggedIn: true, email: "vice.segreto@immaginia.test", role: ruolo, hasValidKey: false })(r);
    // ⚠️ La vecchia regola del server, riprodotta apposta: vedi il commento in
    // cima. Chi si dichiara admin qui dentro i dati ce li avrebbe.
    if (ruolo !== "admin" && ruolo !== "superuser")
      return json({ error: "Unauthorized" }, 401)(r);
    if (p.endsWith("/stats")) return json({ ok: true, users: 2, projects: 66, feedback: 0, activity: 0 })(r);
    if (p.endsWith("/analytics")) {
      if (url.searchParams.get("section") === "users")
        return json({ ok: true, list: UTENTI, perDay: [] })(r);
      return json({ ok: true, perDay: [], formats: [], topUsers: [], latest: [], perAction: [], perPage: [] })(r);
    }
    if (p.endsWith("/feedback") || p.endsWith("/activity")) return json({ ok: true, data: [] })(r);
    return json({ ok: true, data: [], list: [] })(r);
  });

// ─────────────────────────────────────────────────────────────────────────────
console.log("— A) un ADMIN non entra nel pannello e non legge nessuna email —");
{
  const page = await browser.newPage({ viewport: { width: 1400, height: 950 } });
  await page.route("**/api/subscriptions/**", json({ data: null }));
  await mockAdmin(page, "admin");
  await page.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded" });
  // Si aspetta che il primo giro (sessione → chiave) sia finito: la pagina
  // mostra o i numeri o il modulo della chiave, mai i due insieme.
  await page.waitForSelector('[data-testid="admin-login"], [data-testid="admin-stats"]', { timeout: 30000 });
  await page.waitForTimeout(1200);

  check(
    (await page.locator('[data-testid="admin-stats"]').count()) === 0,
    "l'admin NON entra: i numeri del pannello non compaiono",
  );
  check(
    (await page.locator('[data-testid="admin-login"]').count()) === 1,
    "all'admin resta il modulo della chiave, come a un anonimo",
  );
  const testo = (await page.textContent("body")) || "";
  check(
    !testo.includes("marco.delia@gmail.com") && !testo.includes("vice.segreto@immaginia.test"),
    "nessuna email di nessun utente finisce nella pagina",
  );
  check(
    (await page.locator('[data-testid="users-table"]').count()) === 0,
    "nessuna tabella utenti",
  );
  await page.close();
}

// ─────────────────────────────────────────────────────────────────────────────
console.log("— B) CONTROLLO POSITIVO: il superuser entra e i dati ci sono —");
{
  const page = await browser.newPage({ viewport: { width: 1400, height: 950 } });
  await page.route("**/api/subscriptions/**", json({ data: null }));
  await mockAdmin(page, "superuser");
  await page.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="admin-stats"]', { timeout: 30000 });
  check(true, "il superuser entra senza chiave (se questo cade, il pannello e' rotto per tutti)");
  await page.click('[data-testid="stat-users"]');
  await page.waitForSelector('[data-testid="users-table"]', { timeout: 10000 });
  const tabella = (await page.textContent('[data-testid="users-table"]')) || "";
  check(
    tabella.includes("vice.segreto@immaginia.test"),
    "e le email le vede LUI — cioe' nel blocco A c'era davvero qualcosa da nascondere",
  );
  await page.close();
}

// ─────────────────────────────────────────────────────────────────────────────
console.log("— C) la voce «Pannello di controllo» non esiste per un admin —");
// L'anteprima `/dev/analytics-preview` monta un `SessionProvider` annidato: e'
// l'unico posto in cui `UserButton` si disegna senza un login vero. Vedi il
// commento in cima a quella pagina — simulare `/api/auth/session` con
// `page.route` NON funziona, misurato il 3/8.
for (const [ruolo, atteso] of [["admin", 0], ["superuser", 1]]) {
  const page = await browser.newPage({ viewport: { width: 1400, height: 950 } });
  await page.route("**/api/subscriptions/**", json({ data: null }));
  await page.route("**/api/analytics/**", json({ ok: true, data: null }));
  await mockAdmin(page, ruolo);
  await page.goto(`${BASE_URL}/dev/analytics-preview`, { waitUntil: "domcontentloaded" });
  const grilletto = page.locator('[data-testid="menu-avatar"]');
  await grilletto.waitFor({ state: "visible", timeout: 30000 });
  await grilletto.click({ timeout: 20000 });
  await page.locator('[data-testid="menu-my-profile"]').waitFor({ state: "visible", timeout: 20000 });
  // Il menu e' aperto e Radix ha montato il contenuto: adesso contare vuol dire
  // qualcosa. Prima dell'apertura la voce non esiste per NESSUNO, e un
  // controllo li' sarebbe verde sempre.
  const quante = await page.locator('[data-testid="menu-admin-panel"]').count();
  check(
    quante === atteso,
    ruolo === "admin"
      ? `un admin non trova la porta del pannello nel menu (voci trovate: ${quante})`
      : `CONTROLLO POSITIVO: il superuser invece la trova (voci trovate: ${quante})`,
  );
  await page.close();
}

// ─────────────────────────────────────────────────────────────────────────────
console.log("— D) le rotte /api/admin, dal server VERO, non regalano niente —");
// Qui non c'e' nessun mock: sono richieste al server in ascolto. Senza sessione
// e senza chiave la risposta dev'essere 401 — e si guarda il CORPO, non solo il
// numero: lo stesso 401 esce per motivi diversi (lezione del 27/7).
for (const rotta of ["/api/admin/users-list", "/api/admin/stats", "/api/admin/analytics?section=users", "/api/admin/claim-superuser"]) {
  const risposta = await fetch(`${BASE_URL}${rotta}`);
  const corpo = await risposta.text();
  check(
    risposta.status === 401,
    `${rotta} → 401 senza sessione (ricevuto ${risposta.status})`,
  );
  check(
    !corpo.includes("@") || corpo.includes("Unauthorized") || corpo.includes("no-session"),
    `${rotta} → il corpo dice il rifiuto e non contiene indirizzi: ${corpo.slice(0, 80)}`,
  );
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) {
  console.log("FALLITI:", ko.join(" | "));
  process.exitCode = 1;
}
await browser.close();
