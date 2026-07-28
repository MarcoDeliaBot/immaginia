// «CHIEDO UNA CRITICA» sulla pagina pubblica del lavoro (26/7, punto 6).
//
// Le regole (due frasi intere, almeno un pregio, niente numeri nudi) hanno i
// test unitari in tests/portfolio-reputation.test.ts. Qui si verifica che il
// modulo sia dove serve — sotto il lavoro, dove lo si guarda — e che si
// comporti diversamente con l'autore, con un visitatore e con chi è entrato.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const check = (c, m) => {
  (c ? ok : ko).push(m);
  console.log(c ? "  ✅" : "  ❌", m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 1200, height: 1100 } });
await ctx.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});

const design = {
  id: "d1",
  projectId: "p1",
  title: "Locandina concerto",
  thumbnailUrl: null,
  width: 800,
  height: 1000,
  likeCount: 3,
  liked: false,
  useCount: 1,
  authorName: "Ada",
  authorHandle: "ada",
  authorImage: null,
  mine: false,
  // Chi guarda ha fatto l'accesso: lo dice il SERVER insieme al disegno, non
  // `useSession` dal browser. È il motivo per cui questo campo esiste — con la
  // lettura lato client la pagina mostrava «accedi per criticare» per un
  // istante anche a chi era già dentro, e in un test con la sessione simulata
  // non cambiava mai idea.
  signedIn: false,
};

const CRITIQUES = {
  critiques: [
    {
      id: "c1",
      authorName: "Bea",
      authorHandle: "bea",
      axes: { composizione: 4, colore: 3, tipografia: 2, messaggio: 4 },
      strength: "La gerarchia fra titolo e data è chiarissima da lontano.",
      suggestion: "Il corpo del testo secondario si perde: proverei mezzo punto in più.",
      createdAt: "2026-07-25",
    },
  ],
  summary: {
    count: 1,
    average: 3.3,
    reliable: false,
    perAxis: [
      { axis: "composizione", label: "Composizione", average: 4 },
      { axis: "colore", label: "Colore", average: 3 },
      { axis: "tipografia", label: "Tipografia", average: 2 },
      { axis: "messaggio", label: "Messaggio", average: 4 },
    ],
  },
};

const mockDesign = (page, payload) =>
  page.route("**/api/social/design/**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ design: payload }),
    }),
  );

const session = (page, user) =>
  page.route("**/api/auth/session**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: user
        ? JSON.stringify({ user, expires: "2999-01-01T00:00:00Z" })
        : "{}",
    }),
  );

try {
  // ═══ 1) Visitatore senza account: legge, non scrive ═══
  console.log("— visitatore —");
  {
    const page = await ctx.newPage();
    await mockDesign(page, design);
    await session(page, null);
    await page.route("**/api/portfolio/critiques/**", (r) =>
      r.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(CRITIQUES),
      }),
    );

    await page.goto(`${BASE_URL}/d/d1`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page.waitForSelector('[data-testid="critique-section"]', { timeout: 30_000 });
    check(true, "il modulo critica è sulla pagina pubblica del lavoro");

    await page.waitForSelector('[data-testid="critique-summary"]', { timeout: 15_000 });
    const summary = await page.textContent('[data-testid="critique-summary"]');
    check(/3\.3/.test(summary), "la media delle critiche è visibile");
    check(
      (await page.locator('[data-testid="critique-summary"]').textContent()).length > 30,
      "con una sola critica si avvisa che la media non è ancora affidabile",
    );
    check(
      (await page.locator('[data-testid="critique-list"] > li').count()) === 1,
      "le critiche già scritte si leggono senza account",
    );
    await page.waitForSelector('[data-testid="critique-login"]', { timeout: 10_000 });
    check(
      (await page.locator('[data-testid="critique-form"]').count()) === 0,
      "senza account si invita ad entrare invece di mostrare un modulo che fallirebbe",
    );
    await page.close();
  }

  // ═══ 2) L'autore non critica il proprio lavoro ═══
  console.log("— autore —");
  {
    const page = await ctx.newPage();
    await mockDesign(page, { ...design, mine: true, signedIn: true });
    await session(page, { id: "u1", name: "Ada", email: "ada@x.com" });
    await page.route("**/api/portfolio/critiques/**", (r) =>
      r.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ critiques: [], summary: null }),
      }),
    );

    await page.goto(`${BASE_URL}/d/d1`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page.waitForSelector('[data-testid="critique-own"]', { timeout: 30_000 });
    check(
      (await page.locator('[data-testid="critique-form"]').count()) === 0,
      "l'autore non può criticare il proprio lavoro",
    );
    await page.waitForSelector('[data-testid="critique-none"]', { timeout: 10_000 });
    check(true, "senza critiche lo dice, invece di mostrare una lista vuota");
    await page.close();
  }

  // ═══ 3) Chi è entrato scrive: numeri nudi rifiutati, critica intera accettata ═══
  console.log("— critica scritta —");
  {
    const page = await ctx.newPage();
    let sent = null;
    await mockDesign(page, { ...design, signedIn: true });
    await session(page, { id: "u2", name: "Bea", email: "bea@x.com" });
    await page.route("**/api/portfolio/critiques/**", (r) => {
      if (r.request().method() !== "POST") {
        return r.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ critiques: [], summary: null }),
        });
      }
      sent = JSON.parse(r.request().postData() || "{}");
      const strength = String(sent.strength || "");
      // Il vero server applica `validateCritique`: qui si riproduce il rifiuto
      // sui voti senza spiegazione, che è il motivo per cui la regola esiste.
      if (strength.trim().length < 15) {
        return r.fulfill({
          status: 400,
          contentType: "application/json",
          body: JSON.stringify({
            ok: false,
            errors: ["Scrivi che cosa funziona: un voto senza spiegazione non insegna niente."],
          }),
        });
      }
      return r.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(CRITIQUES),
      });
    });

    await page.goto(`${BASE_URL}/d/d1`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page.waitForSelector('[data-testid="critique-form"]', { timeout: 30_000 });

    // voti senza parole → rifiutata
    await page.click('[data-testid="critique-composizione-4"]');
    await page.click('[data-testid="critique-colore-3"]');
    await page.click('[data-testid="critique-send"]');
    await page.waitForSelector('[data-testid="critique-errors"]', { timeout: 15_000 });
    check(
      (await page.textContent('[data-testid="critique-errors"]')).length > 20,
      "un voto senza spiegazione viene rifiutato con una frase, non con un codice",
    );
    check(
      (await page.locator('[data-testid="critique-sent"]').count()) === 0,
      "una critica rifiutata non viene data per inviata",
    );

    // critica intera → accettata
    await page.fill(
      '[data-testid="critique-strength"]',
      "La gerarchia fra titolo e data è chiarissima da lontano.",
    );
    await page.fill(
      '[data-testid="critique-suggestion"]',
      "Il corpo del testo secondario si perde: proverei mezzo punto in più.",
    );
    await page.click('[data-testid="critique-send"]');
    await page.waitForSelector('[data-testid="critique-sent"]', { timeout: 15_000 });
    check(sent?.axes?.composizione === 4, "i voti per asse arrivano al server");
    check(
      String(sent?.suggestion || "").includes("mezzo punto"),
      "il suggerimento arriva al server",
    );
    check(
      (await page.locator('[data-testid="critique-form"]').count()) === 0,
      "dopo l'invio il modulo lascia il posto alla conferma",
    );
    await page.close();
  }
} catch (error) {
  check(false, `eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\n═══ ${ok.length}/${ok.length + ko.length} verifiche superate ═══`);
if (ko.length) {
  console.log("FALLITE:", ko.join(" | "));
  process.exit(1);
}
