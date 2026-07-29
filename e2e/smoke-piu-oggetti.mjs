// ─────────────────────────────────────────────────────────────────────────────
// PIÙ OGGETTI DIVENTANO PIÙ LIVELLI (voce 2i, 29/7 — Marco: «non deve trovare
// solo i testi ma anche gli oggetti»).
//
// BiRefNet non produce «un soggetto»: produce una matte, e dentro possono
// esserci macchie separate — due persone, un cane e una bici. Fino a ieri
// finivano tutte in UN livello, non perche' fosse giusto ma perche' nessuno le
// aveva mai divise.
//
// Questa prova non guarda se il modulo esiste (quello lo dicono gli unitari):
// chiama il foglio con DUE ritagli e conta i livelli che nascono. Con il codice
// di ieri ne nasceva uno solo, e la differenza e' visibile nel pannello
// Livelli — che e' dove l'utente la cerca.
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
const pg = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const json = (b) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(b) });

try {
  await pg.route("**/api/auth/session**", json({}));
  await pg.route("**/api/subscriptions/**", json({ data: { active: true } }));
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });

  const etichette = await pg.evaluate(async () => {
    // Tre PNG minuscoli: lo sfondo e DUE oggetti staccati.
    const tinta = (colore) => {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 44;
      const x = c.getContext("2d");
      x.fillStyle = colore;
      x.fillRect(0, 0, 64, 44);
      return c.toDataURL("image/png");
    };
    const ed = window.__ed;
    ed.addImage(tinta("#EF4444"));
    await new Promise((r) => setTimeout(r, 450));
    const img = ed.canvas.getActiveObject();

    ed.replaceWithDecomposition(
      {
        backgroundUrl: tinta("#2563EB"),
        subjectUrls: [tinta("#22C55E"), tinta("#F59E0B")],
        blocks: [],
        naturalWidth: 64,
        naturalHeight: 44,
      },
      img,
    );
    await new Promise((r) => setTimeout(r, 900));
    return ed.canvas
      .getObjects()
      .filter((o) => o.type === "image")
      .map((o) => o.label ?? "(senza nome)");
  });

  console.log("     livelli immagine:", JSON.stringify(etichette));

  // TRE immagini: lo sfondo e i due oggetti. Con il codice di ieri erano due.
  check(etichette.length === 3, `due oggetti diventano due livelli, piu' lo sfondo (${etichette.length})`);
  check(
    etichette.includes("Sfondo (ricostruito)"),
    "lo sfondo resta, e si chiama ancora cosi'",
  );
  // I nomi devono DISTINGUERSI: tre livelli chiamati tutti «Soggetto» sono tre
  // righe che nel pannello non si riconoscono — il difetto delle sette icone
  // grigie, spostato altrove.
  const oggetti = etichette.filter((x) => x.startsWith("Oggetto"));
  check(oggetti.length === 2, `gli oggetti si chiamano «Oggetto 1» e «Oggetto 2» (${oggetti.join(", ")})`);
  check(new Set(oggetti).size === oggetti.length, "e i nomi non si ripetono");

  // ── E CON UN OGGETTO SOLO NON CAMBIA NIENTE ──
  // Il caso normale deve restare identico: stesso numero di livelli, stesso
  // nome di sempre. Una funzione nuova che cambia il comportamento di chi non
  // la usa e' una regressione, non un miglioramento.
  const unoSolo = await pg.evaluate(async () => {
    const tinta = (colore) => {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 44;
      const x = c.getContext("2d");
      x.fillStyle = colore;
      x.fillRect(0, 0, 64, 44);
      return c.toDataURL("image/png");
    };
    const ed = window.__ed;
    ed.addImage(tinta("#111827"));
    await new Promise((r) => setTimeout(r, 450));
    const img = ed.canvas.getActiveObject();
    ed.replaceWithDecomposition(
      {
        backgroundUrl: tinta("#2563EB"),
        subjectUrl: tinta("#22C55E"),
        blocks: [],
        naturalWidth: 64,
        naturalHeight: 44,
      },
      img,
    );
    await new Promise((r) => setTimeout(r, 900));
    return ed.canvas
      .getObjects()
      .filter((o) => o.type === "image")
      .map((o) => o.label ?? "");
  });
  check(
    unoSolo.includes("Soggetto"),
    `con un oggetto solo il livello si chiama ancora «Soggetto» (${JSON.stringify(unoSolo)})`,
  );
} catch (e) {
  check(false, "eccezione: " + String(e).slice(0, 200));
} finally {
  await browser.close();
}

console.log(fallite.length ? `\n❌ ${fallite.length} controlli falliti` : "\n✅ PIÙ OGGETTI OK");
process.exit(fallite.length ? 1 : 0);
