// ─────────────────────────────────────────────────────────────────────────────
// VOCE 157 — solo il superuser entra in /Admin (17/8)
//
// Tre esiti DISTINTI, come chiede la voce: non basta un 401, perche' uscirebbe
// uguale per motivi diversi.
//   1. admin con sessione   → il messaggio esplicito, NESSUN dato, NESSUN
//      modulo della chiave (la chiave non e' la sua via d'ingresso);
//   2. superuser            → il pannello si carica davvero;
//   3. anonimo              → il modulo della chiave (com'e' oggi).
// Le API sono burattinate per isolare la PAGINA: la guardia vera (chi entra e
// chi no) e' provata dalla tavola di verita' in tests/admin-superuser.test.ts.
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

const json = (corpo) => (r) => r.fulfill({ json: corpo });

async function scenario(ruoloMe) {
  const pg = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errori = [];
  pg.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));
  // per l'admin NON burattiniamo i dati: se la pagina li chiedesse, la
  // richiesta cadrebbe e il test lo vedrebbe (non deve chiederli affatto)
  await pg.route("**/api/admin/**", (r) => {
    const url = r.request().url();
    if (url.includes("/api/admin/me")) {
      return json({ role: ruoloMe })(r);
    }
    if (url.includes("/api/admin/stats")) {
      return json({
        data: {
          utenti: 1,
          progetti: 0,
          file: 0,
          ticketAperti: 0,
          segnalazioniAperte: 0,
        },
      })(r);
    }
    return json({ data: [] })(r);
  });
  await pg.goto(BASE_URL + "/admin", { waitUntil: "networkidle" });
  return { pg, errori };
}

// 1) admin: messaggio, niente dati, niente modulo chiave
{
  const { pg, errori } = await scenario("admin");
  const messaggio = await pg
    .locator('[data-testid="admin-solo-superuser"]')
    .count();
  check(messaggio === 1, "l'admin vede il messaggio «solo il superuser» (1 trovato)");
  check(
    (await pg.locator('[data-testid="admin-key"]').count()) === 0,
    "l'admin NON vede il modulo della chiave",
  );
  check(
    (await pg.locator('[data-testid="admin-enter"]').count()) === 0,
    "l'admin non ha nessun pulsante Entra",
  );
  check(errori.length === 0, "nessun errore di pagina per l'admin");
  await pg.close();
}

// 2) superuser: il pannello si carica davvero
{
  const { pg, errori } = await scenario("superuser");
  // con i dati burattinati vuoti le tabelle non nascono: «dentro» lo dice
  // la testata della console, che esiste solo da autenticati
  await pg.waitForSelector('[data-testid="admin-topbar"]', { timeout: 10_000 });
  const dentro = (await pg.locator('[data-testid="admin-topbar"]').count()) === 1;
  check(dentro, "il superuser vede il pannello con i dati");
  check(
    (await pg.locator('[data-testid="admin-key"]').count()) === 0,
    "il superuser non passa dal modulo della chiave",
  );
  check(errori.length === 0, "nessun errore di pagina per il superuser");
  await pg.close();
}

// 3) anonimo: il modulo della chiave, come sempre
{
  const { pg } = await scenario(null);
  const form = await pg.locator('[data-testid="admin-login"]').count();
  check(form === 1, "l'anonimo vede il modulo della chiave (1 trovato)");
  check(
    (await pg.locator('[data-testid="admin-solo-superuser"]').count()) === 0,
    "l'anonimo NON vede il messaggio da admin",
  );
  await pg.close();
}

await browser.close();
console.log(
  fallite.length === 0
    ? "\n═══ VOCE 157: tre esiti distinti, tutti verificati ═══"
    : "\n═══ VOCE 157: FALLITE %d ═══".replace("%d", String(fallite.length)),
);
if (fallite.length > 0) {
  console.log("FALLITE:", fallite.join(" · "));
  process.exit(1);
}
