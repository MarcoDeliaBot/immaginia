// ─────────────────────────────────────────────────────────────────────────────
// ASSEGNARE PRO O ULTRA DAL PANNELLO (voce 66 — chiesta il 3/8, ritrovata il 6/8)
//
// ── PERCHE' QUESTA PROVA ESISTE ──
// Dal 3/8 al 6/8 la tabella `piano_assegnato` c'era, la migrazione la creava e
// `abbonamento.ts` la LEGGEVA — ma nessuna riga del progetto ci scriveva dentro.
// Meta' struttura, con la porta murata, e invisibile: `BETA_OPEN_ACCESS` rende
// tutti Ultra, quindi il buco si sarebbe visto il giorno del lancio.
//
// Quindi qui non si guarda che la colonna «Piano» compaia: si guarda **che cosa
// il pannello MANDA**. Se premendo «Assegna» non parte una POST col piano, il
// motivo e la persona giusti, la porta e' ancora murata — e nessuna asserzione
// sull'aspetto lo direbbe. E' la stessa lezione della release 50: un pulsante
// che risponde senza fare niente e' peggio di un pulsante che manca.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage({ viewport: { width: 1500, height: 950 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));

const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

await pg.route("**/api/auth/session**", json({ user: { id: "u1", name: "Marco", email: "marco.delia@gmail.com" }, expires: "2027-01-01T00:00:00Z" }));
await pg.route("**/api/subscriptions/**", json({ data: null }));

let assegnazione = null;
await pg.route("**/api/admin/**", (r) => {
  const url = r.request().url();
  const post = r.request().method() === "POST";

  if (url.includes("/api/admin/whoami"))
    return json({ ok: true, loggedIn: true, email: "marco.delia@gmail.com", role: "superuser", hasValidKey: false })(r);
  if (url.includes("/api/admin/me"))
    return json({ ok: true, role: "superuser", email: "marco.delia@gmail.com" })(r);
  if (url.includes("/api/admin/stats"))
    return json({ users: 2, projects: 0, feedback: 0, activity: 0 })(r);

  // Le assegnazioni correnti: una c'e' gia', l'altra no. Servono tutte e due,
  // perche' la cella deve saper dire anche «nessuna assegnazione».
  if (url.includes("/api/admin/piani/correnti"))
    return json({ ok: true, righe: [{ userId: "u2", piano: "pro", motivo: "beta tester", scadeIl: null }] })(r);
  if (url.includes("/api/admin/piani") && post) {
    try {
      assegnazione = JSON.parse(r.request().postData() || "{}");
    } catch {
      assegnazione = null;
    }
    return json({ ok: true })(r);
  }

  if (url.includes("/api/admin/analytics") && url.includes("section=users"))
    return json({
      perDay: [],
      list: [
        { id: "u2", name: "Chi Paga", email: "paga@x.it", createdAt: null, role: "user", projects: 0 },
        { id: "u3", name: "Chi No", email: "no@x.it", createdAt: null, role: "user", projects: 0 },
      ],
    })(r);
  if (url.includes("/api/admin/analytics")) return json({ perDay: [], list: [] })(r);
  return json({ ok: true })(r);
});

try {
  await pg.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  // La sezione «utenti» si apre da sola nell'area persone; se non lo fa, si
  // preme il suo blocco. Si aspetta la CELLA, non un titolo: e' quella la cosa
  // che deve esistere.
  // I contatori in cima sono pulsanti: quello degli utenti apre l'analitica con
  // la tabella. Si preme quello, come farebbe una persona.
  await pg.waitForSelector('[data-testid="stat-users"]', { timeout: 30_000 });
  await pg.click('[data-testid="stat-users"]');
  await pg.waitForSelector('[data-testid="piano-attuale-u2"]', { timeout: 30_000 });

  // 1. L'assegnazione che c'e' si legge, quella che non c'e' lo dice.
  const testoU2 = (await pg.locator('[data-testid="piano-attuale-u2"]').innerText()).trim();
  const testoU3 = (await pg.locator('[data-testid="piano-attuale-u3"]').innerText()).trim();
  check(/pro/i.test(testoU2), `il piano assegnato si vede (${testoU2})`);
  check(/nessuna/i.test(testoU3), `chi non ha assegnazioni lo dichiara (${testoU3})`);

  // 2. Il motivo e' OBBLIGATORIO: senza, non deve partire niente.
  await pg.click('[data-testid="piano-cambia-u3"]');
  await pg.waitForSelector('[data-testid="piano-select-u3"]', { timeout: 10_000 });
  await pg.selectOption('[data-testid="piano-select-u3"]', "ultra");
  await pg.click('[data-testid="piano-conferma-u3"]');
  await pg.waitForTimeout(500);
  check(assegnazione === null, "senza motivo non parte nessuna assegnazione");
  check(
    (await pg.locator('[data-testid="piano-errore-u3"]').count()) > 0,
    "e il pannello dice perche', invece di non fare niente in silenzio",
  );

  // 3. Col motivo, parte la richiesta giusta.
  await pg.fill('[data-testid="piano-motivo-u3"]', "vincitore del concorso");
  await pg.click('[data-testid="piano-conferma-u3"]');
  await pg.waitForFunction(() => true, undefined, { timeout: 1_000 }).catch(() => {});
  await pg.waitForTimeout(800);
  check(Boolean(assegnazione), "premendo «Assegna» parte davvero una richiesta");
  check(assegnazione?.userId === "u3", `va alla persona giusta (${assegnazione?.userId})`);
  check(assegnazione?.piano === "ultra", `col piano scelto (${assegnazione?.piano})`);
  check(
    assegnazione?.motivo === "vincitore del concorso",
    `e col motivo scritto (${assegnazione?.motivo})`,
  );

  // 4. La tabella si aggiorna senza ricaricare: chi ha appena assegnato deve
  //    vedere l'esito, non ricordarselo.
  const dopo = (await pg.locator('[data-testid="piano-attuale-u3"]').innerText()).trim();
  check(/ultra/i.test(dopo), `la riga si aggiorna in loco (${dopo})`);

  check(errori.length === 0, `nessun errore in pagina (${errori.join(" · ") || "nessuno"})`);
} catch (e) {
  check(false, "eccezione: " + String(e).slice(0, 200));
} finally {
  await browser.close();
}

console.log("");
if (fallite.length) {
  console.log(`❌ ${fallite.length} controlli falliti`);
  fallite.forEach((f) => console.log("   ·", f));
  process.exit(1);
}
console.log("✅ ASSEGNAZIONE DEI PIANI OK");
