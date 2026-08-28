// ─────────────────────────────────────────────────────────────────────────────
// IL PANNELLO RIDIMENSIONA, EDIZIONE «CARD ELEGANT» (voce 241)
//
// ── CHE COSA SI PROVA ──
// Il ridisegno tocca SOLO la presentazione, ma proprio per questo ogni funzione
// della 236 va riprovata SOTTO il vestito nuovo: si apre dalla barra, un preset
// scrive i campi e ridimensiona davvero il foglio, il lucchetto nuovo tiene le
// proporzioni, la ricerca filtra e sa dire «niente», l'interruttore cambia
// stato, il suggerimento si toglie. In più: aria-expanded sui gruppi, unità
// che convertono, e il pannello che resta in piedi nel tema scuro.
//
// ── NIENTE PAROLE TRADOTTE ──
// Solo `data-testid` e attributi ARIA: il testo cambia con la lingua.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";

const b = await chromium.launch(launchOptions);
let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };
const dormi = (ms) => new Promise((r) => setTimeout(r, ms));

const PROGETTO = {
  id: "ridim-241",
  name: "Ridimensiona 241",
  json: "",
  width: 1080,
  height: 1080,
  userId: "e2e",
  isTemplate: null,
  thumbnailUrl: null,
  createdAt: "2026-08-28T00:00:00.000Z",
  updatedAt: "2026-08-28T00:00:00.000Z",
};

const apri = async (tema) => {
  const contesto = await b.newContext();
  await contesto.addInitScript((t) => {
    try {
      localStorage.setItem("immaginia.onboarding.v1", "1");
      if (t) localStorage.setItem("immaginia.tema", t);
    } catch {}
  }, tema);
  const p = await contesto.newPage();
  const guastiConsole = [];
  p.on("pageerror", (e) => guastiConsole.push(String(e).slice(0, 120)));

  await p.route("**/api/projects/ridim-241**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: PROGETTO }),
    }),
  );
  await p.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await p.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await p.route("**/api/activity**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

  await p.goto(`${BASE_URL}/editor/ridim-241`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await p.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  await p.waitForSelector('[data-testid="editor-back-dashboard-wordmark"]', { timeout: 20_000 });
  await p.locator('[data-testid="sidebar-resize"]').click();
  await p.waitForSelector('[data-testid="resize-sidebar"]', { timeout: 10_000 });
  return { p, contesto, guastiConsole };
};

/** Il foglio, misurato sul workspace vero, con scadenza: il ridisposizionamento
    intelligente è un lavoro, non un assegnamento — si aspetta il risultato. */
const aspettaFoglio = async (p, w, h, msMax = 8_000) => {
  const scadenza = Date.now() + msMax;
  for (;;) {
    const adesso = await p.evaluate(() => {
      const spazio = window.__ed.getWorkspace();
      return spazio
        ? { w: Math.round(spazio.width), h: Math.round(spazio.height) }
        : { w: 0, h: 0 };
    });
    if (adesso.w === w && adesso.h === h) return true;
    if (Date.now() >= scadenza) return false;
    await dormi(150);
  }
};

// ── 1. LA GERARCHIA A TRE LIVELLI, sotto il vestito nuovo ──────────────────
{
  const { p, contesto, guastiConsole } = await apri();
  check(await p.locator('[data-testid="resize-sidebar"] h2').first().isVisible(), "la card introduttiva c'è (titolo h2)");
  check(await p.locator('[data-testid="resize-custom"]').isVisible(), "la card «misure a mano» c'è");
  const interruttore = p.locator('[data-testid="resize-magic"]');
  check((await interruttore.getAttribute("role")) === "switch", "la ridisposizione intelligente è un interruttore vero (role=switch)");
  check((await interruttore.getAttribute("aria-checked")) === "true", "la ridisposizione intelligente nasce accesa");
  check(await p.locator('[data-testid="resize-apply"]').isVisible(), "la CTA c'è");
  check(await p.locator('[data-testid="resize-tip"]').isVisible(), "la card suggerimento c'è");
  check(await p.locator('[data-testid="resize-ratio"]').isVisible(), "il lucchetto delle proporzioni c'è");

  // ── 2. ACCORDION: una aperta, le altre chiuse col numero di formati ──
  const ig = p.locator('[data-testid="resize-group-ig"]');
  check((await ig.getAttribute("aria-expanded")) === "true", "Instagram nasce aperto (aria-expanded=true)");
  const stampa = p.locator('[data-testid="resize-group-stampa"]');
  check((await stampa.getAttribute("aria-expanded")) === "false", "Stampa nasce chiusa");
  check(await p.locator('[data-testid="resize-preset-np.f.igpost"]').isVisible(), "i preset di Instagram sono a vista");
  await stampa.click();
  await dormi(250);
  check((await stampa.getAttribute("aria-expanded")) === "true", "cliccando, Stampa si apre");
  check((await ig.getAttribute("aria-expanded")) === "false", "e Instagram si chiude: una sola aperta");
  check(await p.locator('[data-testid="resize-preset-np.f.a4"]').isVisible(), "i preset di Stampa si vedono dopo l'apertura");
  await ig.click();
  await dormi(250);

  // ── 3. UN PRESET SCRIVE I CAMPI E RIDIMENSIONA DAVVERO ──────────────────
  await p.locator('[data-testid="resize-preset-np.f.igstory"]').click();
  await dormi(200);
  const w = await p.locator('[data-testid="resize-width"]').inputValue();
  const h = await p.locator('[data-testid="resize-height"]').inputValue();
  check(w === "1080" && h === "1920", `il preset scrive i campi (${w}×${h})`);
  check(await aspettaFoglio(p, 1080, 1920), "il foglio è davvero 1080×1920");
  const checkSuRiga = await p.evaluate(() => {
    const riga = document.querySelector('[data-testid="resize-preset-np.f.igstory"]');
    return Boolean(riga?.querySelector("span.rounded-full"));
  });
  check(checkSuRiga, "il preset scelto porta il check circolare");

  // ── 4. IL LUCCHETTO: chiuso, una misura trascina l'altra ────────────────
  await p.locator('[data-testid="resize-ratio"]').click();
  check((await p.locator('[data-testid="resize-ratio"]').getAttribute("aria-pressed")) === "true", "il lucchetto si chiude (aria-pressed)");
  await p.locator('[data-testid="resize-width"]').fill("400");
  await dormi(150);
  const hBloccato = await p.locator('[data-testid="resize-height"]').inputValue();
  check(hBloccato === "711", `col lucchetto, 400 di larghezza porta l'altezza a 711 (${hBloccato})`);
  await p.locator('[data-testid="resize-ratio"]').click();
  await p.locator('[data-testid="resize-width"]').fill("900");
  await dormi(150);
  const hLiberato = await p.locator('[data-testid="resize-height"]').inputValue();
  check(hLiberato === "711", `rilasciato, l'altezza resta ${hLiberato}`);

  // ── 5. LA CTA APPLICA LE MISURE A MANO ──────────────────────────────────
  await p.locator('[data-testid="resize-height"]').fill("600");
  await p.locator('[data-testid="resize-apply"]').click();
  check(await aspettaFoglio(p, 900, 600), "la CTA ridimensiona a 900×600");

  // ── 6. LA RICERCA FILTRA E SA DIRE «NIENTE» ─────────────────────────────
  // ⚠️ Il termine di ricerca NON si scrive fisso: l'etichetta del preset cambia
  // con la lingua del browser («Storia Instagram» qui, «Instagram Story»
  // altrove) e una prova agganciata a una parola diventa rossa per il mondo,
  // non per un difetto. Lo si ricava dalla pagina, e se ne cerca un pezzo.
  const etichettaRiga = await p.evaluate(() => {
    const riga = document.querySelector('[data-testid="resize-preset-np.f.igstory"]');
    return riga ? (riga.querySelector("span")?.textContent ?? "").trim() : "";
  });
  const termine = etichettaRiga.slice(0, 4).toLowerCase();
  check(termine.length >= 3, `il termine di ricerca si ricava dalla pagina («${termine}» da «${etichettaRiga}»)`);
  await p.locator('[data-testid="resize-search"]').fill(termine);
  await dormi(200);
  check(await p.locator('[data-testid="resize-preset-np.f.igstory"]').isVisible(), `cercando «${termine}» si trova il preset`);
  await p.locator('[data-testid="resize-search"]').fill("zzzzqq");
  await dormi(200);
  check(await p.locator('[data-testid="resize-empty"]').isVisible(), "nessun risultato = stato vuoto elegante");
  await p.locator('[data-testid="resize-search"]').fill("");
  await dormi(200);

  // ── 7. LE UNITÀ CONVERTONO I NUMERI A VISTA ─────────────────────────────
  const primaPx = await p.locator('[data-testid="resize-width"]').inputValue();
  await p.locator('[data-testid="resize-unit"]').selectOption("cm");
  await dormi(150);
  const poiCm = await p.locator('[data-testid="resize-width"]').inputValue();
  check(primaPx === "900" && (poiCm.startsWith("23,8") || poiCm.startsWith("23.8")), `px → cm converte (900px = ${poiCm} cm)`);
  await p.locator('[data-testid="resize-unit"]').selectOption("px");
  await dormi(150);

  // ── 8. IL SUGGERIMENTO SI TOGLIE ────────────────────────────────────────
  await p.locator('[data-testid="resize-tip-close"]').click();
  await dormi(150);
  check(!(await p.locator('[data-testid="resize-tip"]').isVisible()), "la X toglie il suggerimento");

  check(guastiConsole.length === 0, `nessun errore di pagina (${guastiConsole.length})`);
  await contesto.close();
}

// ── 9. IL TEMA SCURO: le card leggono lo stesso ────────────────────────────
{
  const { p, contesto } = await apri("notte");
  const tema = await p.evaluate(() => document.documentElement.dataset.tema);
  check(tema === "notte", "il tema scuro è applicato (data-tema=notte)");
  check(await p.locator('[data-testid="resize-sidebar"]').isVisible(), "nel tema scuro il pannello resta in piedi e leggibile");
  await contesto.close();
}

await b.close();
console.log(ok ? "\nTUTTE VERDI · smoke-ridimensiona-241" : "\nROSSE PRESENTI · smoke-ridimensiona-241");
process.exit(ok ? 0 : 1);
