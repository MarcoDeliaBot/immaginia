// ─────────────────────────────────────────────────────────────────────────────
// LO SPAZIO E LA COMPRESSIONE (31/7).
//
// ── PERCHÉ ESISTE ──
// Fino a oggi **non c'era nessun limite**: un account gratuito poteva caricare
// all'infinito. Con la pubblicità accesa sarebbero stati gigabyte pagati da noi
// per gente che non paga, e nessuno se ne sarebbe accorto fino alla fattura.
//
// ── COSA GUARDA ──
// Che la barra dica un numero VERO e cambi colore quando conta, e che
// l'interruttore della compressione sia spento per chi non ha il Pro — perché è
// esattamente quella la ragione per cui 500 MB bastano.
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
const pg = await browser.newPage({ viewport: { width: 1300, height: 1000 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));

const MB = 1024 * 1024;
let stato = { usato: 100 * MB, totale: 500 * MB, perc: 20, quasiPieno: false, pieno: false, pro: false };

await pg.route("**/api/auth/session**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "u1", name: "Marco", email: "marco.delia@gmail.com" },
      expires: "2027-01-01T00:00:00Z",
    }),
  }),
);
await pg.route("**/api/spazio**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: stato }),
  }),
);

const apri = async () => {
  await pg.goto(`${BASE_URL}/dev/spazio-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="spazio-card"]', { timeout: 30_000 });
};

try {
  await apri();
  const testo = await pg.locator('[data-testid="spazio-testo"]').textContent();
  check(
    (testo ?? "").includes("100,0 MB") && (testo ?? "").includes("500,0 MB"),
    `dice quanto usi e quanto hai, in numeri leggibili («${testo}»)`,
  );
  check(
    (await pg.getAttribute('[data-testid="spazio-barra"]', "data-perc")) === "20",
    "e la barra è al 20%",
  );
  check(
    (await pg.locator('[data-testid="spazio-avviso"]').count()) === 0,
    "al 20% non si spaventa nessuno",
  );

  // ── L'INTERRUTTORE È SPENTO PER CHI NON PAGA ──
  // È la ragione per cui il limite basta: senza compressione, 500 MB sono
  // quaranta foto da telefono.
  check(
    await pg.locator('[data-testid="spazio-comprimi"]').isDisabled(),
    "chi non ha il Pro non può spegnere la compressione",
  );
  check(
    await pg.locator('[data-testid="spazio-comprimi"]').isChecked(),
    "e la compressione è accesa",
  );

  // ── QUASI PIENO: si avvisa PRIMA, non a cose fatte ──
  stato = { usato: 420 * MB, totale: 500 * MB, perc: 84, quasiPieno: true, pieno: false, pro: true };
  await apri();
  const avviso = await pg.locator('[data-testid="spazio-avviso"]').textContent();
  check(
    (avviso ?? "").includes("sta finendo"),
    `all'84% avvisa che sta finendo, non quando è finito («${avviso}»)`,
  );
  check(
    !(await pg.locator('[data-testid="spazio-comprimi"]').isDisabled()),
    "chi ha il Pro può spegnerla",
  );

  // ── PIENO ──
  stato = { usato: 500 * MB, totale: 500 * MB, perc: 100, quasiPieno: true, pieno: true, pro: false };
  await apri();
  const pieno = await pg.locator('[data-testid="spazio-avviso"]').textContent();
  check(
    (pieno ?? "").includes("finito") && (pieno ?? "").includes("Pro"),
    `a spazio finito dice cosa fare, non solo che è finito («${pieno}»)`,
  );

  check(
    errori.length === 0,
    `nessun errore JS (${errori.length}${errori.length ? ": " + errori[0] : ""})`,
  );
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nSpazio: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nSpazio: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
