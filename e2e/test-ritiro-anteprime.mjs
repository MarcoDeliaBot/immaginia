// ─────────────────────────────────────────────────────────────────────────────
// E2E DEL RITIRO (voce 272 — M3): ritiro → l'anteprima non si serve più.
//
// Banco VERO, cache VERA: db-locale-finto (PGlite dietro il protocollo Neon)
// + `next dev` su porta dedicata. Niente `page.route`: qui si prova proprio
// la cache di Next (`unstable_cache`), che un mock non può provare.
//
// La corsa contiene ANCHE la riproduzione del difetto, così il banco si
// autovalida: una cancellazione SENZA invalidazione (la vecchia strada) deve
// lasciare l'anteprima ancora servita — se non la lasciasse, la cache non
// starebbe cachando e il verde del ritiro non proverebbe niente.
//
//   1. pubblica → /d/<id>/og-image risponde 200 (cache innescata);
//   2. DELETE via SQL, senza invalidazione (= il comportamento PRE-cura):
//      og-image risponde ANCORA 200 — il difetto M3, riprodotto;
//   3. ritiro dalla ROTTA (la cura: DELETE + invalidazione dei due tag):
//      og-image risponde 404 e la pagina /d/<id> non mostra più il titolo.
//
// Uso: node e2e/test-ritiro-anteprime.mjs   (si avvia tutto da solo)
// ─────────────────────────────────────────────────────────────────────────────
import { spawn } from "node:child_process";

import bcrypt from "bcryptjs";

const PORTA_BANCO = Number(process.env.RITIRO_PORTA_BANCO ?? 4517);
const PORTA_APP = Number(process.env.RITIRO_PORTA_APP ?? 3223);
const BANCO = `http://127.0.0.1:${PORTA_BANCO}/sql`;
const APP = `http://127.0.0.1:${PORTA_APP}`;

let ok = true;
const check = (c, l) => {
  console.log(`${c ? "PASS" : "FAIL"} · ${l}`);
  if (!c) ok = false;
};

const sql = async (query, params = []) => {
  const r = await fetch(BANCO, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, params }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error("sql: " + JSON.stringify(j).slice(0, 200));
  return j;
};

const attendi = async (nome, prova, giri = 60) => {
  for (let i = 0; i < giri; i += 1) {
    try {
      if (await prova()) return;
    } catch {}
    await new Promise((fine) => setTimeout(fine, 2000));
  }
  throw new Error(`${nome}: non è partito in tempo`);
};

// ── i due processi del banco ────────────────────────────────────────────────
const figli = [];
const lancia = (nome, comando, argomenti, env = {}) => {
  const figlio = spawn(comando, argomenti, {
    env: { ...process.env, ...env },
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
  });
  let coda = "";
  const tieni = (pezzo) => {
    coda = (coda + pezzo.toString()).slice(-2000);
  };
  figlio.stdout.on("data", tieni);
  figlio.stderr.on("data", tieni);
  figlio.on("exit", () => {});
  figli.push({ nome, figlio, log: () => coda });
  return figli.at(-1);
};

const spegni = () => {
  for (const { figlio } of figli) {
    try {
      process.kill(-figlio.pid, "SIGTERM");
    } catch {}
  }
};
process.on("exit", spegni);
process.on("SIGINT", () => process.exit(130));
process.on("SIGTERM", () => process.exit(143));

// ── il barattolo dei cookie, quel poco che serve ────────────────────────────
const barattolo = new Map();
const conserva = (risposta) => {
  for (const riga of risposta.headers.getSetCookie?.() ?? []) {
    const [coppia] = riga.split(";");
    const [nome, ...valore] = coppia.split("=");
    barattolo.set(nome.trim(), valore.join("="));
  }
};
const cookie = () =>
  [...barattolo.entries()].map(([n, v]) => `${n}=${v}`).join("; ");

const banco = lancia("banco", process.execPath, [
  "scripts/db-locale-finto.mjs",
  `--porta=${PORTA_BANCO}`,
]);
const app = lancia(
  "app",
  "npx",
  ["next", "dev", "-p", String(PORTA_APP)],
  {
    DATABASE_URL: "postgresql://finto:finto@127.0.0.1:5432/finto",
    DB_LOCALE_FINTO: BANCO,
    AUTH_SECRET: "prova-ritiro-272-non-e-un-segreto",
    AUTH_TRUST_HOST: "true",
  },
);

try {
  await attendi("banco", async () => (await sql("SELECT 1")) !== null);
  console.log("banco pronto");
  await attendi("app", async () => (await fetch(`${APP}/api/health`)).status < 500);
  console.log("app pronta");

  // ── semina: un utente con password e handle, un progetto con miniatura ────
  const UTENTE = "utente-272";
  const PROGETTO = "progetto-272";
  const TITOLO = "Locandina della prova 272";
  // 1×1 PNG rosso, base64 corto: la og-image lo decodifica e lo serve
  const MINIATURA =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  // sul banco alcune migrazioni vecchie si saltano (lo dice db-locale-finto):
  // la colonna handle va dichiarata a mano, come in prova-258-semina.mjs
  await sql(`ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "handle" text`);
  for (const colonna of [
    `"isTemplate" boolean`,
    `"isPro" boolean`,
    `"archived" boolean DEFAULT false`,
    `"folderId" text`,
    `"note" text`,
    `"starred" boolean DEFAULT false`,
    `"deletedAt" timestamp`,
  ]) {
    await sql(`ALTER TABLE "project" ADD COLUMN IF NOT EXISTS ${colonna}`);
  }
  const impronta = await bcrypt.hash("prova-272!", 10);
  await sql(
    `INSERT INTO "user" ("id","name","email","password","handle")
     VALUES ($1,'Utente Prova','utente-272@banco.locale',$2,'utente272')
     ON CONFLICT ("id") DO NOTHING`,
    [UTENTE, impronta],
  );
  await sql(
    `INSERT INTO "project" ("id","name","userId","json","width","height","thumbnailUrl","createdAt","updatedAt")
     VALUES ($1,$2,$3,'{"objects":[]}',800,1000,$4,now(),now())
     ON CONFLICT ("id") DO NOTHING`,
    [PROGETTO, TITOLO, UTENTE, MINIATURA],
  );

  // ── accesso con le credenziali ────────────────────────────────────────────
  const csrfRisposta = await fetch(`${APP}/api/auth/csrf`);
  conserva(csrfRisposta);
  const { csrfToken } = await csrfRisposta.json();
  const accesso = await fetch(`${APP}/api/auth/callback/credentials`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      cookie: cookie(),
    },
    body: new URLSearchParams({
      csrfToken,
      email: "utente-272@banco.locale",
      password: "prova-272!",
    }),
    redirect: "manual",
  });
  conserva(accesso);
  const sessione = [...barattolo.keys()].find((n) => n.includes("session-token"));
  check(Boolean(sessione), `l'accesso con credenziali dà una sessione (${sessione ?? "nessuna"})`);

  // ── 1) pubblica, e innesca le cache d'anteprima ───────────────────────────
  const pubblica = await fetch(`${APP}/api/social/publish/${PROGETTO}`, {
    method: "POST",
    headers: { cookie: cookie() },
  });
  const corpoPubblica = await pubblica.json().catch(() => null);
  check(
    pubblica.status === 200 && corpoPubblica?.ok === true && corpoPubblica?.id,
    `pubblicazione riuscita (${pubblica.status}, id=${corpoPubblica?.id})`,
  );
  const ID = corpoPubblica.id;

  const anteprima1 = await fetch(`${APP}/d/${ID}/og-image`);
  check(anteprima1.status === 200, `l'anteprima si serve da pubblicato (${anteprima1.status})`);
  const pagina1 = await (await fetch(`${APP}/d/${ID}`)).text();
  check(pagina1.includes(TITOLO), "la pagina /d/<id> porta il titolo nei metadati");

  // ── 2) IL DIFETTO, RIPRODOTTO: cancellare SENZA invalidare (pre-cura) ─────
  await sql(`DELETE FROM "public_design" WHERE "id" = $1`, [ID]);
  const anteprimaStantia = await fetch(`${APP}/d/${ID}/og-image`);
  check(
    anteprimaStantia.status === 200,
    `SENZA invalidazione l'anteprima resta servita dalla cache (${anteprimaStantia.status}) — il difetto M3, e la prova che la cache sta cachando`,
  );

  // ── 3) LA CURA: il ritiro dalla rotta butta le cache ──────────────────────
  const ritiro = await fetch(`${APP}/api/social/publish/${PROGETTO}`, {
    method: "DELETE",
    headers: { cookie: cookie() },
  });
  const corpoRitiro = await ritiro.json().catch(() => null);
  check(
    ritiro.status === 200 && corpoRitiro?.ok === true,
    `il ritiro risponde ok (${ritiro.status})`,
  );
  check(
    corpoRitiro?.anteprimeInvalidate === true,
    "e dice di aver buttato le anteprime",
  );

  const anteprima2 = await fetch(`${APP}/d/${ID}/og-image`);
  check(
    anteprima2.status === 404,
    `dopo il ritiro l'anteprima NON si serve più (${anteprima2.status})`,
  );
  const pagina2 = await (await fetch(`${APP}/d/${ID}`)).text();
  check(!pagina2.includes(TITOLO), "e la pagina /d/<id> non porta più il titolo");

  // ── controprova: ripubblicare riaccende tutto ─────────────────────────────
  const ripubblica = await fetch(`${APP}/api/social/publish/${PROGETTO}`, {
    method: "POST",
    headers: { cookie: cookie() },
  });
  const corpoRipubblica = await ripubblica.json().catch(() => null);
  const anteprima3 = corpoRipubblica?.id
    ? await fetch(`${APP}/d/${corpoRipubblica.id}/og-image`)
    : { status: 0 };
  check(
    ripubblica.status === 200 && anteprima3.status === 200,
    `ripubblicare riaccende l'anteprima (${ripubblica.status}, og ${anteprima3.status})`,
  );

  console.log(ok ? "\n✅ RITIRO ANTEPRIME OK" : "\n❌ RITIRO ANTEPRIME FALLITO");
} catch (errore) {
  console.log("ERRORE:", String(errore).slice(0, 300));
  for (const { nome, log } of figli) console.log(`— coda log ${nome} —\n${log()}`);
  ok = false;
} finally {
  spegni();
}
process.exit(ok ? 0 : 1);
