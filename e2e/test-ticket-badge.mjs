// Notifica ticket nel pannello /admin (richiesta Marco 24/7): il link "Ticket"
// porta il numero di ticket aperti e si aggiorna da solo. API mockate.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
import { TEMI, controllaTema, preparaTema, schemaDi } from "./tema-sonda.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

const ADMIN_KEY = "imm-setup-2026";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

/** Apre /admin con un conteggio ticket mockato e ritorna la pagina. */
/**
 * ⚠️ `tema` e' arrivato il 23/8. Prima non c'era, quindi ogni corsa apriva la
 * console senza dichiarare niente («sistema» -> giorno) e il colore del pallino
 * veniva confrontato col token **solo alla luce**. Il valore predefinito e'
 * `null`, cioe' «come prima»: i blocchi nati di giorno continuano a girare
 * esattamente com'erano.
 */
const openAdmin = async (counts, tema = null) => {
  const page = await browser.newPage({
    viewport: { width: 1400, height: 1000 },
    ...(tema ? { colorScheme: schemaDi(tema) } : {}),
  });
  // Il tema si scrive PRIMA della navigazione, dove lo legge il prodotto: a
  // pagina aperta e' una corsa contro l'idratazione, e si perde sotto carico.
  if (tema) await preparaTema(page, tema, BASE_URL);
  const state = { counts, calls: 0 };
  await page.route("**/api/admin/**", (route) => {
    const url = new URL(route.request().url());
    const json = (body, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (url.pathname.endsWith("/me")) return json({ role: "superuser" });
    if (url.pathname.endsWith("/tickets/count")) {
      state.calls += 1;
      return state.counts === "error"
        ? json({ error: "boom" }, 500)
        : json({ ok: true, ...state.counts });
    }
    if (url.pathname.endsWith("/abuse")) {
      return json({ available: false, entries: [], counts: {}, rateLimit: null });
    }
    if (url.pathname.endsWith("/stats")) {
      return json({ ok: true, users: 1, projects: 1, feedback: 0, activity: 0 });
    }
    return json({ ok: true, data: [] });
  });
  await page.goto(`${BASE_URL}/admin`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await page.waitForSelector('[data-testid="admin-tickets-link"]', { timeout: 20_000 });
  return { page, state };
};

try {
  // ── 1. Ticket aperti → il numero compare sulla scritta "Ticket" ──
  {
    const { page } = await openAdmin({ open: 7, working: 2, urgent: 0 });
    await page.waitForSelector('[data-testid="admin-ticket-badge"]', { timeout: 10_000 });
    const badge = page.locator('[data-testid="admin-ticket-badge"]');
    check((await badge.textContent()).includes("7"), "mostra il numero dei ticket aperti");
    check(
      (await badge.getAttribute("data-urgent")) === "false",
      "senza priorità alta il badge non allarma",
    );
    const link = await page.textContent('[data-testid="admin-tickets-link"]');
    check(link.includes("Ticket"), "il numero sta sulla scritta Ticket, non altrove");
    const title = await badge.getAttribute("title");
    check(
      title.includes("7 ticket aperti") && title.includes("2 in lavorazione"),
      "il passaggio del mouse spiega il dettaglio",
    );
    await page.close();
  }

  // ── 2. Zero aperti → nessun pallino (un badge "0" è solo rumore) ──
  {
    const { page } = await openAdmin({ open: 0, working: 3, urgent: 0 });
    await page.waitForTimeout(1500);
    check(
      (await page.locator('[data-testid="admin-ticket-badge"]').count()) === 0,
      "con zero ticket aperti non compare nessun badge",
    );
    await page.close();
  }

  // ── 3. Priorità alta → rosso, senza aggiungere un secondo numero, NEI DUE TEMI ──
  //
  // ⚠️ FINO AL 23/8 QUESTO CONFRONTO GIRAVA SOLO DI GIORNO, e non era scritto.
  // Il pallino si confronta col token `--adm-danger-pieno`, che nei due temi ha
  // due valori diversi: guardarne uno solo vuol dire non sapere niente
  // dell'altro. Il difetto che questo blocco esiste per prendere — «la classe
  // c'e' ma non arriva a dipingere niente» — puo' benissimo capitare in un tema
  // e non nell'altro, ed e' proprio il caso che sarebbe passato liscio.
  //
  // Il giorno gira per primo: la controprova notturna confronta `--background`
  // con quello letto di giorno sulla stessa pagina.
  const fondiDiGiorno = new Map();
  for (const tema of TEMI) {
    const { page } = await openAdmin({ open: 4, working: 0, urgent: 2 }, tema.nome);
    await page.waitForSelector('[data-testid="admin-ticket-badge"]', { timeout: 10_000 });

    const { sbagliati } = await controllaTema(page, tema.nome, fondiDiGiorno, "/admin");
    if (sbagliati.length) {
      // Nessun colore e' affidabile: si dice, e non si misura.
      check(false, `[${tema.nome}] TEMA NON APPLICATO — ${sbagliati.join(" · ")}`);
      await page.close();
      continue;
    }

    const badge = page.locator('[data-testid="admin-ticket-badge"]');
    check((await badge.getAttribute("data-urgent")) === "true", `[${tema.nome}] la priorità alta è segnalata`);
    // ⚠️ RISCRITTA L'8/8, con la conversione della console ai token.
    // Cercava «bg-red-600» dentro l'attributo class, cioe' il NOME di un
    // colore: quel nome non esiste piu' e la prova e' diventata rossa senza che
    // il pallino avesse smesso di essere rosso. Adesso guarda il colore
    // DIPINTO e lo confronta col token del tema. E' piu' forte della versione
    // di prima per due motivi: sopravvive a una rinominazione, e si accorge del
    // caso in cui la classe c'e' ma non arriva a dipingere niente.
    const dipinto = await badge.evaluate((e) => {
      const cv = document.createElement("canvas");
      cv.width = cv.height = 4;
      const ctx = cv.getContext("2d", { willReadFrequently: true });
      const px = (c) => {
        ctx.clearRect(0, 0, 4, 4);
        ctx.fillStyle = c;
        ctx.fillRect(0, 0, 4, 4);
        const d = ctx.getImageData(2, 2, 1, 1).data;
        return [d[0], d[1], d[2]].join(",");
      };
      const token = getComputedStyle(document.documentElement)
        .getPropertyValue("--adm-danger-pieno")
        .trim();
      return { sfondo: px(getComputedStyle(e).backgroundColor), atteso: px(token) };
    });
    check(
      dipinto.sfondo === dipinto.atteso,
      `[${tema.nome}] e si vede: il pallino e' dipinto col rosso del tema (${dipinto.sfondo})`,
    );
    check(
      (await badge.textContent()).includes("4"),
      `[${tema.nome}] il numero resta quello degli aperti, non si somma`,
    );
    await page.close();
  }

  // ── 4. Numeri enormi non sfondano il layout ──
  {
    const { page } = await openAdmin({ open: 1234, working: 0, urgent: 0 });
    await page.waitForSelector('[data-testid="admin-ticket-badge"]', { timeout: 10_000 });
    const text = await page.textContent('[data-testid="admin-ticket-badge"]');
    check(text.includes("99+"), "oltre 99 mostra 99+ invece di sfondare il bottone");
    await page.close();
  }

  // ── 5. Se l'API fallisce il badge non inventa uno zero ──
  {
    const { page } = await openAdmin("error");
    await page.waitForTimeout(1500);
    check(
      (await page.locator('[data-testid="admin-ticket-badge"]').count()) === 0,
      "API in errore: nessun badge inventato, e il pannello resta usabile",
    );
    check(
      (await page.locator('[data-testid="admin-tickets-link"]').count()) === 1,
      "il link Ticket continua a funzionare",
    );
    await page.close();
  }

  // ── 6. Si aggiorna da solo tornando sulla scheda ──
  {
    const { page, state } = await openAdmin({ open: 1, working: 0, urgent: 0 });
    await page.waitForSelector('[data-testid="admin-ticket-badge"]', { timeout: 10_000 });
    const before = state.calls;
    state.counts = { open: 9, working: 0, urgent: 0 };
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await page.waitForFunction(
      () =>
        document
          .querySelector('[data-testid="admin-ticket-badge"]')
          ?.getAttribute("data-open") === "9",
      { timeout: 10_000 },
    );
    check(state.calls > before, "rientrando sulla scheda ricontrolla subito");
    pass("il numero si aggiorna senza ricaricare la pagina");
    await page.close();
  }
} catch (error) {
  fail(`eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) {
  console.log("FALLITI:", ko.join(" | "));
  process.exit(1);
}
