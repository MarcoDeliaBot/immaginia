// ─────────────────────────────────────────────────────────────────────────────
// IL PLANNER AUDITATO ANCHE DI NOTTE (23/8)
//
// ── DA DOVE NASCE ──
// Tre prove del Planner — `test-planner-studio.mjs`,
// `test-planner-mobile-extremes.mjs`, `test-planner-calendar-sources.mjs` —
// fanno girare axe sullo Studio, e axe porta con se' la regola `color-contrast`.
// Fino al 23/8 nessuna delle tre accendeva il tema notte: gli assi di axe
// guardavano lo Studio alla luce e **zero volte al buio**, e la cosa non era
// scritta da nessuna parte.
//
// ── PERCHE' UNA PASSATA A PARTE, E NON IL DOPPIO DELLO SCENARIO ──
// Nelle tre prove l'audit e' UNA riga in fondo a uno scenario lungo e pieno di
// stato (documenti, temi salvati, conflitti, esportazioni). Rifare tutto due
// volte costerebbe il doppio del tempo di corsa per riguardare, di notte, cose
// che col tema non c'entrano niente. Qui si riapre lo Studio in un contesto
// nuovo, in tema notte, e si audita **quella** superficie: e' la parte che i
// colori la ha.
//
// ⚠️ QUESTA PASSATA E' PIU' STRETTA DELLO SCENARIO CHE LA OSPITA, E VA DETTO:
// lo Studio viene aperto e basta, senza i passi che nello scenario lo portano
// in stati piu' avanzati (catalogo aperto, conflitto in corso, anteprima di una
// pagina viva). Quegli stati, di notte, restano non auditati — e' un punto
// cieco dichiarato, non una copertura che si finge intera.
//
// ⚠️ E il tema si scrive dove lo scrive il prodotto, con la controprova sul
// documento e sul CSS: il perche' delle due braccia sta in `e2e/tema-sonda.mjs`.
// ─────────────────────────────────────────────────────────────────────────────
import AxeBuilder from "@axe-core/playwright";

import { controllaTema, preparaTema } from "./tema-sonda.mjs";

/**
 * Apre lo Studio del Planner in tema notte e ci fa girare axe.
 *
 * Torna `{ arrivato, motivi, bloccanti, nodi }`:
 *  · `arrivato` false significa che il tema NON e' sulla pagina, e allora
 *    nessun esito e' affidabile — chi chiama deve dirlo, non stampare un verde;
 *  · `nodi` e' quanti elementi axe ha davvero guardato: zero non e' «tutto
 *    verde», e' «non ho guardato».
 */
export const auditaPlannerDiNotte = async (browser, baseUrl, {
  viewport = { width: 1440, height: 960 },
  percorso = "/dev/dashboard-preview",
} = {}) => {
  // ⚠️ IL GIORNO SI MISURA QUI DENTRO, e non si prende in prestito dalla pagina
  // dello scenario: quella pagina non dichiara nessun tema, quindi porta
  // `data-scelta-tema="sistema"` e il confronto sarebbe fra due cose diverse.
  // Un metro va misurato con lo stesso metro. Costa un caricamento in piu' e
  // rende questa passata autosufficiente: chi la chiama non deve preparare
  // niente.
  const fondiDiGiorno = new Map();
  const diGiorno = await browser.newContext({ viewport, colorScheme: "light" });
  await preparaTema(diGiorno, "giorno", baseUrl);
  try {
    const pg = await diGiorno.newPage();
    await pg.goto(`${baseUrl}${percorso}`, { waitUntil: "domcontentloaded", timeout: 45_000 });
    await pg.waitForSelector('[data-testid="cockpit-path-planner"]', { timeout: 45_000 });
    const { sbagliati } = await controllaTema(pg, "giorno", fondiDiGiorno, percorso);
    if (sbagliati.length) {
      return { arrivato: false, motivi: [`di giorno: ${sbagliati.join(" · ")}`], bloccanti: [], nodi: 0 };
    }
  } finally {
    await diGiorno.close();
  }

  const contesto = await browser.newContext({ viewport, colorScheme: "dark" });
  await preparaTema(contesto, "notte", baseUrl);
  await contesto.addInitScript(() => {
    try {
      localStorage.setItem("immaginia.onboarding.v1", "1");
    } catch {}
  });
  const pagina = await contesto.newPage();
  try {
    await pagina.goto(`${baseUrl}${percorso}`, { waitUntil: "domcontentloaded", timeout: 45_000 });
    // ⚠️ Non basta che il pulsante ci sia: deve avere il suo `onClick`, cioe'
    // React deve aver idratato. E' la stessa attesa dello scenario che ospita
    // questa passata, e senza di lei il clic parte e non fa niente.
    await pagina.waitForFunction(() => {
      const el = document.querySelector('[data-testid="cockpit-path-planner"]');
      if (!el) return false;
      const props = Object.keys(el).find((k) => k.startsWith("__reactProps$"));
      return Boolean(props && typeof el[props]?.onClick === "function");
    }, null, { timeout: 45_000 });

    const { sbagliati } = await controllaTema(pagina, "notte", fondiDiGiorno, percorso);
    if (sbagliati.length) return { arrivato: false, motivi: sbagliati, bloccanti: [], nodi: 0 };

    await pagina.getByTestId("cockpit-path-planner").click();
    await pagina.getByTestId("planner-studio").waitFor({ state: "visible", timeout: 45_000 });

    const esito = await new AxeBuilder({ page: pagina })
      .include('[data-testid="planner-studio"]')
      .analyze();
    const bloccanti = esito.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical",
    );
    // Quanti elementi axe ha davvero attraversato: la somma dei nodi di ogni
    // esito, comprese le regole passate. E' il numero che, mancando, ha tenuto
    // invisibile per mesi il punto cieco del 22/8.
    const nodi =
      esito.passes.reduce((n, r) => n + r.nodes.length, 0) +
      esito.violations.reduce((n, r) => n + r.nodes.length, 0) +
      esito.incomplete.reduce((n, r) => n + r.nodes.length, 0);
    return { arrivato: true, motivi: [], bloccanti, nodi };
  } finally {
    await contesto.close();
  }
};
