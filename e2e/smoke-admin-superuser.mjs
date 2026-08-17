// ─────────────────────────────────────────────────────────────────────────────
// VOCE 157 «entrambi» — chi apre /Admin (17/8)
//
// Il 16/8 la voce aveva chiuso la porta all'admin; il 17/8 Marco si e'
// corretto — «157 entrambi» — e questa suite segue la decisione nuova.
// Quattro esiti DISTINTI: non basta guardare un 401, perche' lo stesso stato
// esce per motivi diversi, quindi si guarda che cosa la pagina MOSTRA.
//   1. admin con sessione      → entra nel pannello, senza modulo della chiave;
//   2. superuser con sessione  → entra, e in piu' e' l'unico che cambia i ruoli;
//   3. utente qualunque        → NON entra: gli resta il modulo della chiave;
//   4. anonimo                 → il modulo della chiave (com'e' sempre stato).
// Le API sono burattinate per isolare la PAGINA: la guardia vera (chi entra,
// chi promuove) e' provata dalle tavole di verita' in
// tests/admin-superuser.test.ts, database compreso.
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

// `autorizzato` false = il server rifiuta le letture (401), che e' quello che
// succede davvero a un utente senza ruolo: la pagina deve ricadere sul modulo
// della chiave invece di mostrare dati.
async function scenario(ruoloMe, autorizzato = true) {
  const pg = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errori = [];
  pg.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));
  await pg.route("**/api/admin/**", (r) => {
    const url = r.request().url();
    if (url.includes("/api/admin/me")) {
      return json({ role: ruoloMe })(r);
    }
    if (!autorizzato) {
      return r.fulfill({ status: 401, json: { error: "Unauthorized" } });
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

// 1) admin: entra, come prima della 157
{
  const { pg, errori } = await scenario("admin");
  // ⚠️ «dentro» lo dice `admin-stats`, non la testata della console:
  // `admin-topbar` vive in `admin-shell.tsx`, cioè nel LAYOUT, e c'è anche
  // davanti al modulo della chiave. Misurato il 17/8: usarla come prova
  // d'ingresso fa passare la suite per il motivo sbagliato.
  await pg.waitForSelector('[data-testid="admin-stats"]', { timeout: 10_000 });
  check(
    (await pg.locator('[data-testid="admin-stats"]').count()) === 1,
    "l'admin entra nel pannello (i numeri della console ci sono)",
  );
  check(
    (await pg.locator('[data-testid="admin-key"]').count()) === 0,
    "l'admin non passa dal modulo della chiave: entra con la sessione",
  );
  check(errori.length === 0, "nessun errore di pagina per l'admin");
  await pg.close();
}

// 2) superuser: entra anche lui
{
  const { pg, errori } = await scenario("superuser");
  await pg.waitForSelector('[data-testid="admin-stats"]', { timeout: 10_000 });
  check(
    (await pg.locator('[data-testid="admin-stats"]').count()) === 1,
    "il superuser vede il pannello",
  );
  check(
    (await pg.locator('[data-testid="admin-key"]').count()) === 0,
    "il superuser non passa dal modulo della chiave",
  );
  check(errori.length === 0, "nessun errore di pagina per il superuser");
  await pg.close();
}

// 3) utente senza ruolo: NON entra — questa non si tocca
{
  const { pg } = await scenario("user", false);
  await pg.waitForSelector('[data-testid="admin-login"]', { timeout: 10_000 });
  check(
    (await pg.locator('[data-testid="admin-login"]').count()) === 1,
    "l'utente senza ruolo resta davanti al modulo della chiave",
  );
  check(
    (await pg.locator('[data-testid="admin-stats"]').count()) === 0,
    "l'utente senza ruolo NON vede i numeri della console",
  );
  await pg.close();
}

// 4) anonimo: il modulo della chiave, come sempre — questa non si tocca
{
  const { pg } = await scenario(null, false);
  check(
    (await pg.locator('[data-testid="admin-login"]').count()) === 1,
    "l'anonimo vede il modulo della chiave (1 trovato)",
  );
  check(
    (await pg.locator('[data-testid="admin-stats"]').count()) === 0,
    "l'anonimo NON vede i numeri della console",
  );
  await pg.close();
}

await browser.close();
console.log(
  fallite.length === 0
    ? "\n═══ VOCE 157 «entrambi»: quattro esiti distinti, tutti verificati ═══"
    : "\n═══ VOCE 157 «entrambi»: FALLITE %d ═══".replace("%d", String(fallite.length)),
);
if (fallite.length > 0) {
  console.log("FALLITE:", fallite.join(" · "));
  process.exit(1);
}
