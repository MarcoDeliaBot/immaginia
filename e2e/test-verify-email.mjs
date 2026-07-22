import { chromium } from "playwright";

// VERIFICA EMAIL ([A14]): la pagina /verify-email conferma il token da sola e
// mostra esito; il pannello Account mostra lo stato (verificata / non) e il
// pulsante per (ri)inviare il link. Le API sono mockate (l'invio vero dipende
// da SMTP, che qui non c'è).

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });

const session = {
  user: { id: "e2e", name: "Marco", email: "marco@immaginia.com" },
  expires: "2999-01-01T00:00:00Z",
};

const newPage = async () => {
  const ctx = await b.newContext({ viewport: { width: 900, height: 900 } });
  const pg = await ctx.newPage();
  await pg.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });
  await pg.route("**/api/auth/session**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(session) }));
  return { ctx, pg };
};

// ── /verify-email: token valido → esito OK ──
{
  const { ctx, pg } = await newPage();
  await pg.route("**/api/users/verify-email", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { verified: true } }) }),
  );
  await pg.goto("http://localhost:3000/verify-email?token=good-token", { waitUntil: "domcontentloaded", timeout: 60_000 });
  const ok = await pg.waitForSelector('[data-testid="verify-ok"]', { timeout: 15_000 }).then(() => true).catch(() => false);
  check(ok, "token valido → messaggio di conferma");
  await ctx.close();
}

// ── /verify-email: token rifiutato → esito errore ──
{
  const { ctx, pg } = await newPage();
  await pg.route("**/api/users/verify-email", (r) =>
    r.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ error: "invalid" }) }),
  );
  await pg.goto("http://localhost:3000/verify-email?token=bad-token", { waitUntil: "domcontentloaded", timeout: 60_000 });
  const err = await pg.waitForSelector('[data-testid="verify-error"]', { timeout: 15_000 }).then(() => true).catch(() => false);
  check(err, "token non valido → messaggio di errore");
  await ctx.close();
}

// ── /verify-email: senza token → errore senza chiamare l'API ──
{
  const { ctx, pg } = await newPage();
  let called = false;
  await pg.route("**/api/users/verify-email", (r) => { called = true; return r.fulfill({ status: 200, contentType: "application/json", body: "{}" }); });
  await pg.goto("http://localhost:3000/verify-email", { waitUntil: "domcontentloaded", timeout: 60_000 });
  const err = await pg.waitForSelector('[data-testid="verify-error"]', { timeout: 15_000 }).then(() => true).catch(() => false);
  check(err, "senza token → errore");
  check(!called, "senza token NON chiama l'API");
  await ctx.close();
}

// ── Account: email NON verificata → prompt + invio link ──
{
  const { ctx, pg } = await newPage();
  await pg.route("**/api/users/me", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { name: "Marco", email: "marco@immaginia.com", emailVerified: null } }) }),
  );
  await pg.route("**/api/subscriptions/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { active: true, beta: true } }) }));
  let sendCalled = false;
  await pg.route("**/api/users/send-verification", (r) => { sendCalled = true; return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { sent: true } }) }); });
  await pg.goto("http://localhost:3000/account", { waitUntil: "domcontentloaded", timeout: 60_000 });
  const prompt = await pg.waitForSelector('[data-testid="email-unverified"]', { timeout: 15_000 }).then(() => true).catch(() => false);
  check(prompt, "email non verificata → compare il prompt");
  if (prompt) {
    await pg.click('[data-testid="email-verify-send"]');
    await pg.waitForTimeout(400);
    check(sendCalled, "il pulsante invia la richiesta di verifica");
  } else {
    check(false, "il pulsante invia la richiesta di verifica");
  }
  await ctx.close();
}

// ── Account: email verificata → badge, niente prompt ──
{
  const { ctx, pg } = await newPage();
  await pg.route("**/api/users/me", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { name: "Marco", email: "marco@immaginia.com", emailVerified: "2026-07-01T10:00:00Z" } }) }),
  );
  await pg.route("**/api/subscriptions/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { active: true, beta: true } }) }));
  await pg.goto("http://localhost:3000/account", { waitUntil: "domcontentloaded", timeout: 60_000 });
  const badge = await pg.waitForSelector('[data-testid="email-verified"]', { timeout: 15_000 }).then(() => true).catch(() => false);
  check(badge, "email verificata → badge di conferma");
  check((await pg.locator('[data-testid="email-unverified"]').count()) === 0, "email verificata → niente prompt");
  await ctx.close();
}

await b.close();
console.log(`\n${failures.length ? "✗" : "✓"} verify-email: ${total - failures.length}/${total}`);
process.exit(failures.length ? 1 : 0);
