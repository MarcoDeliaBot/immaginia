// ─────────────────────────────────────────────────────────────────────────────
// LA REVISIONE CON ANCORAGGI E RISPOSTE (voce 268) — la prova a DUE SESSIONI.
//
// Due browser nel stesso processo, lo stesso link di revisione, e un finto
// server con la MEMORIA condivisa: quello che una sessione manda, l'altra lo
// rilegge. È il flusso di Marco:
//
//   sessione B (Claudia, commenter) — apre il link, sceglie lo strumento AREA,
//     trascina sulla tela, manda l'annotazione (con w/h nel corpo);
//   sessione A (Marco, approver)    — apre lo stesso link, VEDE l'area, RISPONDE
//     al filone (parentCommentId), poi APPROVA;
//   lo stato finito: due commenti (ancora-area + risposta agganciata), revisione
//     approvata. E le versioni per il confronto sono nella risposta del GET.
//
// Serve il dev server: l'indirizzo viene da `BASE_URL` (e2e-base.mjs).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const TOKEN = "token-di-prova-lungo-abbastanza-per-la-rotta-268";

// ── IL SERVER FINTO CON MEMORIA ── non è un mock muto: le annotazioni mandate
// da una sessione compaiono nella lettura dell'altra, come fa il database.
const stato = {
  comments: [],
  reviewStatus: "in_review",
  annotazioniConArea: 0,
  risposte: 0,
  approvazioni: 0,
};

const intercetta = (page) => {
  return page.route("**/api/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    const json = (body, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === `/api/collaboration/review/${TOKEN}` && route.request().method() === "GET") {
      return json({
        project: {
          id: "p-268",
          name: "Locandina festival — revisione",
          width: 1080,
          height: 1350,
          thumbnailUrl: "/copertina-prova-268.png",
          updatedAt: new Date().toISOString(),
        },
        role: "approver", // entrambe le sessioni vedono i bottoni; i RUOLI veri
        expiresAt: "2027-01-01T00:00:00.000Z", // sono provati nelle suite della 144
        comments: stato.comments,
        versions: [
          {
            id: "v-1",
            name: "Prima bozza",
            thumbnailUrl: "/copertina-prova-268-v1.png",
            createdAt: new Date(Date.now() - 86_400_000).toISOString(),
          },
        ],
        review: { status: stato.reviewStatus, actorName: null, revision: "a".repeat(64), receipts: [] },
      });
    }
    if (path.endsWith("/comments") && route.request().method() === "POST") {
      const corpo = route.request().postDataJSON();
      const commento = {
        id: `c-${stato.comments.length + 1}`,
        guestName: corpo.guestName ?? null,
        text: corpo.text ?? "",
        x: corpo.x ?? null,
        y: corpo.y ?? null,
        w: corpo.w ?? null,
        h: corpo.h ?? null,
        parentCommentId: corpo.parentCommentId ?? null,
        status: "open",
        createdAt: new Date().toISOString(),
      };
      stato.comments.push(commento);
      if (commento.w !== null && commento.h !== null) stato.annotazioniConArea++;
      if (commento.parentCommentId) stato.risposte++;
      return json({ data: commento }, 201);
    }
    if (path.endsWith("/status") && route.request().method() === "PATCH") {
      stato.approvazioni++;
      stato.reviewStatus = route.request().postDataJSON().status;
      return json({ ok: true });
    }
    if (path.endsWith("/me")) return json({ role: "superuser" });
    return json({ ok: true, data: [], list: [] });
  });
};

// Un PNG da 1×1 per le due immagini (attuale e versione)
const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const paginaConImmagine = async (page) => {
  await page.addInitScript(() => localStorage.setItem("immaginia.lang", "it"));
  await page.route("**/copertina-prova-268*.png", (route) =>
    route.fulfill({
      status: 200,
      contentType: "image/png",
      body: Buffer.from(PNG.split(",")[1], "base64"),
    }),
  );
  await intercetta(page);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

try {
  // ══ SESSIONE B — Claudia (commenter): l'annotazione ad AREA ═══════════════
  console.log("\n── SESSIONE B (commenter): annota un'AREA ──");
  const ctxB = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
  const paginaB = await ctxB.newPage();
  await paginaConImmagine(paginaB);
  await paginaB.goto(`${BASE_URL}/review/${TOKEN}`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await paginaB.locator('[data-testid="review-canvas"]').waitFor({ state: "visible", timeout: 30_000 });

  await paginaB.locator('[data-testid="review-name"]').fill("Claudia");
  // sceglie lo strumento AREA
  await paginaB.locator('[data-testid="review-tool-area"]').click();

  // trascina sulla tela: da un punto interno verso il basso a destra
  const tela = paginaB.locator('[data-testid="review-canvas"]');
  const box = await tela.boundingBox();
  if (!box) throw new Error("tela non visibile");
  await paginaB.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.3);
  await paginaB.mouse.down();
  await paginaB.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5, { steps: 8 });
  await paginaB.mouse.up();

  // scrive e manda
  await paginaB.locator('[data-testid="review-comment-input"]').fill("Questo spazio è vuoto: ci va il titolo del festival.");
  await paginaB.locator('[data-testid="review-comment-send"]').click();
  await paginaB
    .locator('[data-testid="review-area"]')
    .waitFor({ state: "visible", timeout: 10_000 })
    .then(() => check(true, "l'area annotata appare sulla tela (rettangolo)"))
    .catch(() => check(false, "l'area annotata NON appare sulla tela"));

  const rect = await paginaB.locator('[data-testid="review-area"]').boundingBox();
  check(
    rect ? rect.width > 50 && rect.height > 30 : false,
    `l'area ha le dimensioni del trascinamento (${rect ? `${Math.round(rect.width)}×${Math.round(rect.height)}` : "niente"})`,
  );

  await ctxB.close();

  // ══ SESSIONE A — Marco (approver): legge, risponde, approva ═══════════════
  console.log("\n── SESSIONE A (approver): risponde e approva ──");
  const ctxA = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
  const paginaA = await ctxA.newPage();
  await paginaConImmagine(paginaA);
  await paginaA.goto(`${BASE_URL}/review/${TOKEN}`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await paginaA.locator('[data-testid="review-canvas"]').waitFor({ state: "visible", timeout: 30_000 });

  // vede l'annotazione di Claudia: la sessione A non ha mandato niente, quindi
  // ciò che vede arriva dalla memoria condivisa del server
  await paginaA
    .locator('[data-testid="review-area"]')
    .waitFor({ state: "visible", timeout: 10_000 })
    .then(() => check(true, "Marco vede l'area annotata da Claudia"))
    .catch(() => check(false, "Marco NON vede l'annotazione"));
  await paginaA.locator('[data-testid="review-name"]').fill("Marco");

  // risponde al filone
  await paginaA.locator('[data-testid^="review-reply-"]').first().click();
  await paginaA.locator('[data-testid^="review-reply-input-"]').fill("Giusto, ci metto il titolo e rimando in revisione.");
  await paginaA.locator('[data-testid^="review-reply-send-"]').click();
  // L'article radice contiene anche la risposta: cercando il testo negli
  // article si trovano due elementi. Il paragrafo della risposta e' uno solo.
  await paginaA
    .locator('[data-testid="review-comment-item"] > p')
    .filter({ hasText: "Giusto, ci metto il titolo" })
    .waitFor({ timeout: 10_000 })
    .then(() => check(true, "la risposta appare nel filone"))
    .catch((errore) => check(false, `la risposta non appare: ${errore.message}`));

  // il confronto prima/dopo: c'è la versione, il pulsante apre, il cursore muove
  await paginaA.locator('[data-testid="review-compare-open"]').click();
  await paginaA.locator('[data-testid="review-compare"]').waitFor({ state: "visible", timeout: 10_000 });
  await paginaA.locator('[data-testid="review-compare-slider"]').fill("25");
  check(true, "il confronto prima/dopo si apre e il cursore si muove");

  // approva
  await paginaA.locator('[data-testid="review-approve"]').click();
  await paginaA
    .getByText("Progetto approvato")
    .waitFor({ timeout: 10_000 })
    .then(() => check(true, "l'approvazione passa"))
    .catch(() => check(false, "l'approvazione non è partita"));

  await ctxA.close();

  // ══ LO STATO FINITO, MISURATO SUL SERVER FINTO ════════════════════════════
  console.log("\n── LO STATO FINITO ──");
  check(stato.annotazioniConArea === 1, `una annotazione con area (viste: ${stato.annotazioniConArea})`);
  check(stato.risposte === 1, `una risposta agganciata al filone (viste: ${stato.risposte})`);
  const risposta = stato.comments.find((c) => c.parentCommentId);
  const radice = stato.comments.find((c) => c.w !== null);
  check(
    risposta && radice && risposta.parentCommentId === radice.id,
    "la risposta punta al commento radice dell'area",
  );
  check(stato.reviewStatus === "approved", `lo stato della revisione è approved (${stato.reviewStatus})`);
} catch (e) {
  check(false, `guasto: ${String(e.message ?? e).slice(0, 200)}`);
}

await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: annotazione ad area, risposta e approvazione, a due sessioni.");
