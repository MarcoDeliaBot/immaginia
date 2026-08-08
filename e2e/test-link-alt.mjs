import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// LINK + TESTO ALTERNATIVO su elemento (recupero ROADMAP: linkData c'era nel
// formato, mancava la UI). Verifichiamo che i due campi del pannello proprietà
// scrivano linkData/linkPageId/altText sull'oggetto e che sopravvivano alla
// serializzazione (toJSON con le chiavi custom).

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const pg = await b.newPage({ viewport: { width: 1500, height: 1000 } });
await pg.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });
await pg.route("**/api/auth/session**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 45_000 });

  await pg.evaluate(() => {
    const ed = window.__ed, f = window.__fabric, c = ed.canvas;
    const r = new f.Rect({ left: 150, top: 150, width: 200, height: 120, fill: "#7C3AED" });
    c.add(r);
    c.setActiveObject(r);
    c.fire("selection:created", { selected: [r] });
    c.requestRenderAll();
    window.__o = r;
  });

  await pg.waitForSelector('[data-testid="sec-linkA11y"]', { timeout: 8_000 });
  check(true, "la sezione «Link e accessibilità» compare quando selezioni un elemento");

  // apri la sezione se fosse compressa
  if ((await pg.getAttribute('[data-testid="sec-linkA11y"]', "aria-expanded")) !== "true") {
    await pg.locator('[data-testid="sec-linkA11y"]').click();
  }
  await pg.waitForSelector('[data-testid="prop-link"]', { state: "visible", timeout: 5_000 });

  await pg.fill('[data-testid="prop-link"]', "https://immaginia.com");
  await pg.locator('[data-testid="prop-link"]').press("Enter");
  await pg.fill('[data-testid="prop-alt"]', "Riquadro viola di prova");
  await pg.locator('[data-testid="prop-alt"]').press("Enter");
  await pg.selectOption('[data-testid="prop-page-link"]', { index: 1 });
  await pg.waitForTimeout(300);

  const data = await pg.evaluate(() => {
    const o = window.__o;
    const json = window.__ed.canvas.toJSON(["linkData", "linkPageId", "altText", "objectId"]);
    const withData = (json.objects || []).find((x) => x.linkData || x.altText) || {};
    return { link: o.linkData, pageLink: o.linkPageId, alt: o.altText, jLink: withData.linkData, jPageLink: withData.linkPageId, jAlt: withData.altText };
  });

  check(data.link === "https://immaginia.com", `il link è salvato sull'oggetto (${data.link})`);
  check(data.alt === "Riquadro viola di prova", `il testo alternativo è salvato sull'oggetto (${data.alt})`);
  check(data.jLink === "https://immaginia.com", "il link sopravvive alla serializzazione (toJSON)");
  check(Boolean(data.pageLink), "la destinazione a una pagina interna è salvata sull'oggetto");
  check(data.jPageLink === data.pageLink, "la destinazione interna sopravvive alla serializzazione");
  check(data.jAlt === "Riquadro viola di prova", "il testo alternativo sopravvive alla serializzazione (toJSON)");

  // svuotando il campo, la proprietà si azzera (undefined, JSON pulito)
  await pg.fill('[data-testid="prop-link"]', "");
  await pg.locator('[data-testid="prop-link"]').press("Enter");
  await pg.waitForTimeout(200);
  const cleared = await pg.evaluate(() => window.__o.linkData);
  check(!cleared, "svuotando il campo il link torna vuoto (nessun residuo nel JSON)");
} catch (e) {
  check(false, "eccezione: " + (e?.message || e));
}

await b.close();
console.log(`\n${failures.length ? "✗" : "✓"} link-alt: ${total - failures.length}/${total}`);
process.exit(failures.length ? 1 : 0);
