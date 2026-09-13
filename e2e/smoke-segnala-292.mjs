// ─────────────────────────────────────────────────────────────────────────────
// VOCE 298, LETTERA 292: IL SEGNALA PROVATO SUL VIVO.
//
// La 220 è fusa (POST /messages/:id/segnala, i sei motivi, il freno condiviso,
// il ticket ad alta priorità) e `tests/social-messages-segnala-220.test.ts` la
// copre in suite: questa smoke la prova VIVO — browser vero, server vero.
//
// ── COSA MISURA (il blocco del GIRO) ──
//  1. i SEI motivi del validatore passano, un settimo è un 400;
//  2. il freno `socialMutationLimit("report")` è PRIMA di ogni lettura: una
//     volta esaurito il budget (20/giorno) anche una richiesta che sarebbe un
//     404 risponde 429;
//  3. 404 `non-trovato` a chi il messaggio NON l'ha ricevuto;
//  4. il ticket in Admin: categoria `segnalazione`, priorità `alta`,
//     subject «Messaggio segnalato: <id>» — letto nella pagina /admin/tickets
//     e, se c'è, nel banco finto via `FINTO_SQL_URL`.
//
// ── DOVE GIRA ── serve un server VIVO con un database: in locale si accende
// con il banco finto (idioma di `scripts/db-locale-finto.mjs`):
//   DATABASE_URL=postgresql://finto:finto@127.0.0.1:5432/finto \
//   DB_LOCALE_FINTO=http://127.0.0.1:4499/sql AUTH_SECRET=… \
//   RATE_LIMIT_STORE=memoria npx next dev -p 3220
// e la smoke si lancia con BASE_URL=http://localhost:3220 FINTO_SQL_URL=http://127.0.0.1:4499/sql
// AUTH_SECRET=… node e2e/smoke-segnala-292.mjs
// Senza `FINTO_SQL_URL` la parte di semina/verifica-database si saltata con un
// avviso dichiarato (su staging i dati non li creo io).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { encode } from "@auth/core/jwt";
import { BASE_URL } from "./e2e-base.mjs";

const SEGRETO = process.env.AUTH_SECRET || "segreto-smoke-292";
const FINTO = process.env.FINTO_SQL_URL || "";
const ALICE = "alice-292";
const BOB = "bob-292";
const N = (i) => `m-292-${String(i).padStart(2, "0")}`;

const ok = [], ko = [], avvisi = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

/** Semina utenti e messaggi nel banco finto, e rilegge il ticket creato. */
const sqlFinto = async (sql, params = []) => {
  const r = await fetch(FINTO, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: sql, params }),
  });
  if (!r.ok) throw new Error(`banco finto ${r.status}: ${await r.text()}`);
  return (await r.json()).rows ?? [];
};

const cookieDi = async (nome) => {
  const token = await encode({ token: { id: ALICE, sub: ALICE }, secret: SEGRETO, salt: nome, maxAge: 3600 });
  return { name: nome, value: token, url: BASE_URL };
};

if (FINTO) {
  const utenti = `INSERT INTO "user" ("id","name","email","handle","role","createdAt")
    VALUES ($1,'Alice 292','alice-292@esempio.invalid','alice-292','superuser',now()),
           ($2,'Bob 292','bob-292@esempio.invalid','bob-292','',now())
    ON CONFLICT ("id") DO UPDATE SET "role" = EXCLUDED."role"`;
  await sqlFinto(utenti, [ALICE, BOB]);
  // 24 messaggi bob→alice (ricevuti da chi segnala) + 1 alice→bob (il 404)
  for (let i = 1; i <= 24; i++) {
    await sqlFinto(
      `INSERT INTO "message" ("id","senderId","recipientId","text","read","createdAt")
       VALUES ($1,$2,$3,'Ciao dal vivo 292',false,now()) ON CONFLICT ("id") DO NOTHING`,
      [N(i), BOB, ALICE],
    );
  }
  await sqlFinto(
    `INSERT INTO "message" ("id","senderId","recipientId","text","read","createdAt")
     VALUES ('m-bob-292',$1,$2,'verso l''alto',false,now()) ON CONFLICT ("id") DO NOTHING`,
    [ALICE, BOB],
  );
  // la chat si apre solo fra AMICI (social-messages.ts: la regola del 13/8)
  await sqlFinto(
    `INSERT INTO "friendship" ("id","requesterId","addresseeId","status","createdAt","updatedAt")
     VALUES ('friendship-292',$1,$2,'accepted',now(),now())
     ON CONFLICT ("id") DO NOTHING`,
    [BOB, ALICE],
  );
  console.log(`seminati 24 messaggi ricevuti + 1 non ricevuto + amicizia (utenti ${ALICE}/${BOB})`);
} else {
  avvisi.push("FINTO_SQL_URL assente: semina e verifica-database saltate (serve comunque un database già seminato)");
}

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 1280, height: 950 } });
// sessione di ALICE. Su http il cookie di authjs è il nome PLAIN (quello con
// il prefisso __Secure- esiste solo su https, e il browser rifiuta comunque
// di inviarlo in chiaro): il nome lo sceglie l'origine, non la prova.
const NOME_COOKIE = BASE_URL.startsWith("https://")
  ? "__Secure-authjs.session-token"
  : "authjs.session-token";
await ctx.addCookies([await cookieDi(NOME_COOKIE)]);

try {
  // ═══ 1) IL VIVO NEL BROWSER: bottone sulla bolla ricevuta, sei motivi, 200 ═══
  // Niente mock: thread e messaggi sono quelli SEMINATI nel database vero.
  const page = await ctx.newPage();
  await page.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });
  await page.goto(`${BASE_URL}/messages`, { waitUntil: "domcontentloaded", timeout: 180_000 });
  await page.waitForSelector('[data-testid="thread-item"]', { timeout: 180_000 });
  await page.locator('[data-testid="thread-item"]').first().click();
  await page.waitForSelector('[data-testid="msg-item"]', { timeout: 60_000 });
  await page.waitForFunction(() => document.querySelectorAll('[data-testid="msg-segnala"]').length > 0, undefined, { timeout: 30_000 });
  const bolle = await page.locator('[data-testid="msg-item"]').count();
  check(bolle > 0, `la chat apre sul vivo (${bolle} bolle)`);
  const bottoni = await page.locator('[data-testid="msg-segnala"]').count();
  const mie = await page.locator('[data-testid="msg-item"][data-mine="1"]').count();
  check(bottoni === bolle - mie, `il bottone Segnala c'è solo sulle bolle RICEVUTE (${bottoni} su ${bolle - mie} ricevute, ${mie} mie senza)`);
  await page.locator('[data-testid="msg-segnala"]').first().click();
  await page.waitForSelector('select', { timeout: 15_000 });
  const opzioni = await page.locator('select option').count();
  check(opzioni === 6, `il dialogo offre i SEI motivi del validatore (trovati ${opzioni})`);
  await page.locator('select').selectOption("spam");
  // l'invio parte VIVO: il server vero scrive sul database vero
  let idSegnalato = "";
  const [risposta] = await Promise.all([
    page.waitForResponse((r) => r.url().includes("/segnala"), { timeout: 30_000 }),
    page.locator('form[role="dialog"] button:not([type="button"])').click(),
  ]);
  idSegnalato = risposta.url().split("/messages/")[1]?.split("/segnala")[0] ?? "";
  check(risposta.status() === 200 && !!idSegnalato, `l'invio dal dialogo arriva al server vivo (HTTP ${risposta.status()}, id ${idSegnalato})`);
  await page.close();

  // ═══ 2) I SEI MOTIVI, via API viva, su messaggi ricevuti diversi ═══
  const api = await ctx.request;
  const motivi = ["spam", "harassment", "inappropriate", "impersonation", "copyright", "other"];
  let seiSuSei = true;
  for (let i = 0; i < motivi.length; i++) {
    const r = await api.post(`${BASE_URL}/api/social/messages/${N(2 + i)}/segnala`, {
      data: { reason: motivi[i], details: "prova sul vivo 292" },
    });
    if (r.status() !== 200) { seiSuSei = false; console.log("      ", motivi[i], "→", r.status()); }
  }
  check(seiSuSei, "i sei motivi: tutti 200 dal server vivo");
  const brutto = await api.post(`${BASE_URL}/api/social/messages/${N(8)}/segnala`, { data: { reason: "boh" } });
  check(brutto.status() === 400, `un motivo fuori elenco → 400 dal validatore (HTTP ${brutto.status()})`);

  // ═══ 3) 404 A CHI NON HA RICEVUTO ═══
  const nonMio = await api.post(`${BASE_URL}/api/social/messages/m-bob-292/segnala`, { data: { reason: "spam" } });
  check(nonMio.status() === 404, `chi non l'ha ricevuto vede 404, non 403 (HTTP ${nonMio.status()})`);

  // ═══ 4) IL FRENO: il budget è 20/giorno — a esaurimento anche un 404 diventa 429 ═══
  // consumati fin qui: 1 (dialogo) + 6 (motivi) + 1 (404) = 8; ne restano 12.
  let fine = 0;
  for (let i = 8; i <= 19; i++) {
    const r = await api.post(`${BASE_URL}/api/social/messages/${N(i)}/segnala`, { data: { reason: "spam" } });
    if (r.status() === 200) fine++;
  }
  check(fine === 12, `il 20° report del giorno passa ancora (12/12 al 200)`);
  const oltre = await api.post(`${BASE_URL}/api/social/messages/${N(20)}/segnala`, { data: { reason: "spam" } });
  const oltreNonRicevuto = await api.post(`${BASE_URL}/api/social/messages/m-bob-292/segnala`, { data: { reason: "spam" } });
  check(oltre.status() === 429 && oltreNonRicevuto.status() === 429,
    `esaurito il budget: 429 su id valido (${oltre.status()}) e su uno che sarebbe 404 (${oltreNonRicevuto.status()}) — il freno è PRIMA`);
  const risposta429 = await api.post(`${BASE_URL}/api/social/messages/${N(21)}/segnala`, { data: { reason: "spam" } });
  const corpo429 = await risposta429.json();
  check(risposta429.status() === 429 && corpo429?.error === "rate-limit" && !!corpo429?.retryAfter,
    "il 429 porta error rate-limit e retryAfter");

  // ═══ 5) IL TICKET IN ADMIN, AD ALTA PRIORITÀ ═══
  const subject = `Messaggio segnalato: ${idSegnalato}`;
  const admin = await ctx.newPage();
  // la console legge la chiave dal localStorage: la metto, ma l'accesso vero
  // lo dà la SESSIONE di alice, seminata superuser (la chiave d'avvio chiude
  // appena esiste un superuser — admin-auth.ts:80).
  await admin.addInitScript(() => { try { localStorage.setItem("immaginia.adminKey", "chiave-smoke-292"); } catch {} });
  await admin.goto(`${BASE_URL}/admin/tickets`, { waitUntil: "domcontentloaded", timeout: 180_000 });
  await admin.waitForTimeout(8_000);
  const testoAdmin = await admin.textContent("body");
  check((testoAdmin ?? "").includes(subject), "la console Admin mostra il ticket «" + subject + "»");
  check(/alta/i.test(testoAdmin ?? ""), "la priorità «alta» è visibile nella console");
  await admin.close();

  if (FINTO) {
    // il finto endpoint risponde rowAsArray: le colonne sono per POSIZIONE
    // (subject, category, status, priority, source, refId)
    const ticket = await sqlFinto(
      `SELECT "subject", "category", "status", "priority", "source", "refId" FROM "ticket" WHERE "refId" = $1`,
      [idSegnalato],
    );
    const riga = ticket[0];
    check(Array.isArray(riga) && riga.length === 6
      && riga[0] === subject && riga[1] === "segnalazione"
      && riga[2] === "aperto" && riga[3] === "alta"
      && riga[4] === "social-message" && riga[5] === idSegnalato,
      `nel database: ${JSON.stringify(riga ?? null)}`);
  } else {
    avvisi.push("verifica della riga ticket nel database saltata (niente FINTO_SQL_URL)");
  }
} finally {
  await browser.close();
}

console.log(`\nsmoke-segnala-292: ${ok.length} OK, ${ko.length} FAIL${avvisi.length ? `, avvisi: ${avvisi.length}` : ""}`);
for (const a of avvisi) console.log("  ⚠️", a);
process.exit(ko.length ? 1 : 0);
