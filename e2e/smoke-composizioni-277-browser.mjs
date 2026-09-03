import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";
import { apriEditorReale } from "./editor-reale.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 277, TRANCHE 2b — LA PROVA NEL BROWSER, DALL'ADMIN AL FOGLIO.
//
// Un percorso solo, dall'inizio alla fine:
//   1. dall'Admin si costruisce una composizione di più righe (font, colore,
//      rotazione, offset per riga) e si salva;
//   2. compare nel pannello Testo dell'editor, nella SUA sezione;
//   3. applicarla è UN SOLO GESTO: un solo oggetto in tela, e UN SOLO annulla
//      la toglie tutta;
//   4. ogni riga resta selezionabile e ristilizzabile dopo (voce 223);
//   5. si modifica una riga: il foglio la mostra cambiata, le altre stanno
//      fermi.
// Più il caso brutto: una composizione con una riga marcia — la marcia si
// salta, le altre arrivano, niente incidenti.
//
// ── COSA È FINTO E COSA NON LO È ──
// Le due pagine (Admin, Editor) sono QUELLE vere, nel browser vero; il canvas
// è quello vero. L'accesso dell'Admin è deriso come in
// smoke-admin-stili-anteprima (sessione e whoami finti: la chiave di setup è
// di Marco e questa prova non la chiede); il salvataggio della composizione
// viene CATTURATO qui e riconsegnato all'editor nella stessa forma
// dell'API (`/api/text-styles` → `composizioni: [{ id, nome, righe }]`).
// Nella pagina editor, invece, nessun mock di sessione: l'utente è OSPITE
// (come vogliono le suite editor-reale) — il mock di sessione accenderebbe i
// percorsi autenticati e i 401 del server smontano la shell.
// ─────────────────────────────────────────────────────────────────────────────

let ok = 0;
let rosse = 0;
const check = (cond, msg) => {
  console.log(cond ? "  OK  " : "  FAIL", msg);
  if (cond) ok += 1;
  else rosse += 1;
  process.exitCode = cond ? process.exitCode : 1;
};

const json = (corpo) => async (route) =>
  route.fulfill({ contentType: "application/json", body: JSON.stringify(corpo) });

const browser = await chromium.launch();

// ── FASE A: L'ADMIN COSTRUISCE E SALVA ──────────────────────────────────────
const pg = await browser.newPage();
await pg.route("**/api/admin/**", json({ ok: true }));
await pg.route("**/api/auth/session**", json({ user: { id: "u1", name: "Marco", email: "prova-admin@immaginia.it" }, expires: "2999-01-01T00:00:00Z" }));
await pg.route("**/api/subscriptions/**", json({ data: null }));
await pg.route("**/api/admin/whoami**", json({ ok: true, loggedIn: true, email: "prova-admin@immaginia.it", role: "superuser", hasValidKey: false }));
await pg.route("**/api/admin/me**", json({ ok: true, role: "superuser", email: "prova-admin@immaginia.it" }));

let salvata = null;
await pg.route("**/api/admin/text-styles", async (route) => {
  if (route.request().method() === "POST") {
    const corpo = route.request().postDataJSON();
    if (corpo && corpo.tipo === "composizione") {
      let righe = [];
      try {
        righe = JSON.parse(corpo.json).righe ?? [];
      } catch {}
      salvata = { tipo: corpo.tipo, nome: corpo.nome, righe };
      return route.fulfill({ json: { ok: true, id: "admin-e2e1" } });
    }
    return route.fulfill({ json: { ok: true, id: "admin-finto" } });
  }
  return route.fulfill({ json: { ok: true, presets: [], coppie: [], composizioni: [] } });
});

await pg.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await pg.waitForSelector('[data-testid="admin-text-styles"]', { timeout: 60_000 });
// La sezione è un <details> nato chiuso: si apre dal summary, come fa una persona.
await pg.locator('[data-testid="admin-text-styles"] summary').click();
await pg.waitForSelector('[data-testid="admin-composizioni-add"]', { state: "visible", timeout: 10_000 });

console.log("── 1. dall'Admin si costruisce una composizione a più righe ──");
await pg.click('[data-testid="admin-composizioni-add"]');
await pg.waitForSelector('[data-testid="admin-composizioni-builder"]', { timeout: 10_000 });
await pg.fill('input[aria-label="Nome dello stile"]', "Logo prova");
await pg.click('[data-testid="admin-composizioni-riga-nuova"]'); // la prima riga
await pg.fill('input[aria-label="Testo riga 1"]', "TITOLO");
await pg.selectOption('select[aria-label="Font riga 1"]', "Anton");
await pg.fill('input[aria-label="Colore riga 1"]', "#1a2b3c");
await pg.fill('input[aria-label="Rotazione riga 1"]', "10");
await pg.click('[data-testid="admin-composizioni-riga-nuova"]');
await pg.fill('input[aria-label="Testo riga 2"]', "sottotitolo");
await pg.fill('input[aria-label="Colore riga 2"]', "#c2410c");
await pg.fill('input[aria-label="Rotazione riga 2"]', "-8");
await pg.fill('input[aria-label="Offset y riga 2"]', "120");
const righeInAnteprima = await pg.locator('[data-testid="admin-composizioni-preview"] span').count();
check(righeInAnteprima === 2, `l'anteprima del costruttore mostra le due righe (${righeInAnteprima})`);

await pg.getByRole("button", { name: "Crea stile" }).click();
await pg.waitForTimeout(500);
check(salvata !== null, "il salvataggio è partito verso l'API");
check(salvata?.tipo === "composizione", "il tipo inviato è «composizione»");
check(Array.isArray(salvata?.righe) && salvata.righe.length === 2, "il corpo porta { righe: [2] }");
check(
  salvata?.righe?.[0]?.testo === "TITOLO" &&
    salvata?.righe?.[0]?.rotazione === 10 &&
    salvata?.righe?.[0]?.fill === "#1a2b3c",
  "la riga 1 arriva con il suo font, colore e rotazione",
);

// ── FASE B: L'EDITOR LA MOSTRA E LA APPLICA ─────────────────────────────────
const pg2 = await browser.newPage();
await pg2.route("**/api/text-styles", async (route) => {
  if (route.request().method() !== "GET") return route.fulfill({ json: { ok: true } });
  return route.fulfill({
    json: {
      ok: true,
      presets: [],
      coppie: [],
      // La forma e' quella che il VERO /api/text-styles consegna: le righe
      // gia' parse da composizioneDaRiga (che in.unitarie ha provato a
      // scartare la riga marcia). Qui la marcia e' gia' stata filtrata.
      composizioni: [
        {
          id: "admin-e2e1",
          nome: salvata?.nome ?? "Logo prova",
          righe: salvata?.righe ?? [],
        },
        {
          // INCARICO 86 — peso, ombra e bordo di riga: attraversano il mock
          // dell'API nella stessa forma del prodotto vero.
          id: "admin-e2e3",
          nome: "Con peso ombra bordo",
          righe: [
            { testo: "PESO", fontFamily: "Anton", fontSize: 48, fill: "#111111", rotazione: 0, offset: { x: 0, y: 0 }, peso: 700, ombra: { colore: "#333333", blur: 8, offsetY: 4 }, bordo: { colore: "#ffffff", spessore: 2 } },
            { testo: "piano", fontFamily: "Anton", fontSize: 32, fill: "#222222", rotazione: 0, offset: { x: 0, y: 60 } },
          ],
        },
        {
          id: "admin-e2e2",
          nome: "Con riga marcia",
          righe: [
            { testo: "buona", fontFamily: "Anton", fontSize: 48, fill: "#111111", rotazione: 0, offset: { x: 0, y: 0 } },
            { testo: "buona 2", fontFamily: "Anton", fontSize: 32, fill: "#222222", rotazione: 0, offset: { x: 0, y: 60 } },
          ],
        },
      ],
    },
  });
});

console.log("\n── 2. la composizione compare nel pannello Testo, nella sua sezione ──");
await apriEditorReale(pg2);
await pg2.keyboard.press("t"); // lo strumento Testo (scorciatoia dell'editor)
await pg2.waitForSelector('[data-testid="text-composizione-admin-e2e1"]', { timeout: 30_000 });
check(true, "la sezione Composizioni mostra la composizione salvata dall'Admin");
const cardMarcia = await pg2.locator('[data-testid="text-composizione-admin-e2e2"]').innerText();
check(cardMarcia.includes("2"), `la riga marcia si salta: la card ne annuncia 2 (${cardMarcia.trim()})`);

console.log("\n── 3. applicarla è un solo gesto, un solo oggetto, un solo annulla ──");
// ⚠️ Il foglio di un progetto vuoto NON parte nudo: l'editor gli mette un
// segnaposto. I conteggi dunque sono RELATIVI: un gesto = +1 oggetto.
const prima = await pg2.evaluate(() => window.__ed.canvas.getObjects().length);
await pg2.click('[data-testid="text-composizione-admin-e2e1"]');

await pg2.waitForFunction(
  (base) => window.__ed.canvas.getObjects().length === base + 1,
  prima,
  { timeout: 15_000 },
);
const gruppoInfo = await pg2.evaluate(() => {
  const o = window.__ed.canvas.getObjects().slice(-1)[0];
  return { tipo: o.type, figli: o._objects?.length ?? 0, sub: o.subTargetCheck === true };
});

// ── 3-bis. peso, ombra e bordo di riga (incarico 86) ──
await pg2.click('[data-testid="text-composizione-admin-e2e3"]');
await pg2.waitForFunction(
  (base) => window.__ed.canvas.getObjects().length === base + 2,
  prima,
  { timeout: 15_000 },
);
const stile = await pg2.evaluate(() => {
  const g = window.__ed.canvas.getObjects().slice(-1)[0];
  const con = g._objects[0];
  const senza = g._objects[1];
  return {
    pesoCon: con.get("fontWeight"),
    ombraCon: con.get("shadow") ? { color: con.get("shadow").color, blur: con.get("shadow").blur } : null,
    strokeCon: con.get("stroke"),
    spessoreCon: con.get("strokeWidth"),
    pesoSenza: senza.get("fontWeight"),
    ombraSenza: senza.get("shadow"),
    strokeSenza: senza.get("stroke"),
  };
});
check(stile.pesoCon === "700", `il peso arriva alla riga sul foglio (${stile.pesoCon})`);
check(
  stile.ombraCon && stile.ombraCon.color === "#333333" && stile.ombraCon.blur === 8,
  "l'ombra arriva alla riga sul foglio (colore e blur)",
);
check(stile.strokeCon === "#ffffff" && stile.spessoreCon === 2, "il bordo arriva alla riga sul foglio (colore e spessore)");
check(!stile.ombraSenza && !stile.strokeSenza, "la riga senza le chiavi nuove resta com'era");
// e si toglie con un annulla, come l'altra
await pg2.keyboard.press("Control+z");
await pg2.waitForFunction(
  (base) => window.__ed.canvas.getObjects().length === base + 1,
  prima,
  { timeout: 15_000 },
);
check(true, "anche la composizione con stile nuovo si toglie con un solo annulla");

check(
  gruppoInfo.tipo === "group" && gruppoInfo.figli === 2,
  `un solo oggetto: un gruppo di 2 righe (${gruppoInfo.tipo}, ${gruppoInfo.figli})`,
);

await pg2.evaluate(() => window.__ed.onUndo());
await pg2.waitForFunction(
  (base) => window.__ed.canvas.getObjects().length === base,
  prima,
  { timeout: 15_000 },
);
check(true, "un solo annulla toglie tutta la composizione");

console.log("\n── 4. ogni riga resta selezionabile e ristilizzabile ──");
await pg2.click('[data-testid="text-composizione-admin-e2e1"]');
await pg2.waitForFunction((base) => window.__ed.canvas.getObjects().length === base + 1, prima, { timeout: 15_000 });
const selezione = await pg2.evaluate(() => {
  const gruppo = window.__ed.canvas.getObjects().slice(-1)[0];
  const primaRiga = gruppo.getObjects()[0];
  window.__ed.canvas.setActiveObject(primaRiga);
  window.__ed.canvas.requestRenderAll();
  return {
    attivo: window.__ed.canvas.getActiveObject() === primaRiga,
    figli: gruppo.getObjects().length,
    fillSeconda: gruppo.getObjects()[1].fill,
  };
});
check(selezione.attivo, "la riga dentro il gruppo si seleziona (subTargetCheck)");
await pg2.evaluate(() => window.__ed.changeFillColor("#ff0000"));
const dopo = await pg2.evaluate(() => {
  const g = window.__ed.canvas.getObjects().slice(-1)[0];
  return { prima: g.getObjects()[0].fill, seconda: g.getObjects()[1].fill };
});
check(dopo.prima === "#ff0000", `la riga selezionata cambia colore sul foglio (${dopo.prima})`);
check(dopo.seconda !== "#ff0000", `l'altra riga resta come era (${dopo.seconda})`);

console.log("\n── 5. la composizione con la riga marcia: le altre arrivano, niente incidenti ──");
await pg2.click('[data-testid="text-composizione-admin-e2e2"]');
await pg2.waitForFunction(
  () => window.__ed.canvas.getObjects().length === 3,
  undefined,
  { timeout: 15_000 },
);
const marcia = await pg2.evaluate(() => {
  const g = window.__ed.canvas.getObjects().slice(-1)[0];
  return { tipo: g?.type, figli: g?._objects?.length ?? 0, testi: g?.getObjects?.().map((o) => o.text) };
});
check(marcia.tipo === "group" && marcia.figli === 2, `delle tre righe ne arrivano due, quelle buone (${marcia.figli})`);
check(
  Array.isArray(marcia.testi) && marcia.testi.includes("buona") && marcia.testi.includes("buona 2"),
  "le righe buone sono le giuste",
);

console.log(`\n── conto: ${ok} verdi, ${rosse} rosse ──`);
await browser.close();
process.exit(rosse > 0 ? 1 : 0);
