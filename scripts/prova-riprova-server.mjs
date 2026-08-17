// ─────────────────────────────────────────────────────────────────────────────
// LA RIPROVA CONTRO L'APPLICAZIONE NEXT VERA (voce 131, 15/8).
//
// ── IL BUCO FRA DUE PROVE ──
// `tests/riprova-tenuta-server-reale.test.ts` monta la rotta Hono e la chiama
// in memoria: prova il gestore, l'autenticazione e il verificatore, ma NON il
// giro completo — il middleware di Next, la guardia della demo montata su
// `app.use("*")`, il montaggio sotto `/api`, il corpo che passa da HTTP vero.
// La prova in browser, dall'altra parte, sostituisce quella rotta con una finta.
// In mezzo restava una domanda senza risposta: l'endpoint che esiste davvero,
// servito da `next start`, rifiuta una ricevuta inventata?
//
// Qui si chiede proprio quello, con `fetch` e basta: niente Playwright, perche'
// non c'e' niente da guardare — si misurano codici e corpi.
//
// ── ⚠️ SOLO RIFIUTI, E NON PER PIGRIZIA ──
// Ogni caso qui dentro si ferma PRIMA di R2 e di Neon. La rotta risponde 200 o
// 503 soltanto dopo aver chiamato chi conserva: un 4xx e' quindi la prova che
// non ci e' arrivata, e nessun servizio esterno viene toccato. Il percorso
// accettato — quello che scrive davvero — non e' esercitabile in locale, e
// questo file non finge il contrario.
//
// ── L'AUTENTICAZIONE E' FINTA MA NON DISATTIVATA ──
// Si firma un cookie di sessione vero con la chiave di prova dell'ambiente, con
// lo stesso schema di `tests/scollega-429.test.ts`. `verifyAuth()` lo verifica
// per davvero: il controllo positivo senza cookie deve dare 401.
// ─────────────────────────────────────────────────────────────────────────────
import { randomUUID } from "node:crypto";

import { encode } from "@auth/core/jwt";
import sharp from "sharp";

const BASE = process.env.BASE_URL || "http://localhost:3131";
const SEGRETO = process.env.AUTH_SECRET;
const COOKIE = "authjs.session-token";
const UTENTE = "utente-prova-131-http";
const ROTTA = `${BASE}/api/ai/immagini/riprova`;

if (!SEGRETO) {
  console.error("AUTH_SECRET assente: senza non si puo' firmare il cookie di prova.");
  process.exit(2);
}

const esiti = [];
let totale = 0;
const check = (condizione, messaggio) => {
  totale += 1;
  console.log(condizione ? "  OK" : "  FAIL", messaggio);
  if (!condizione) esiti.push(messaggio);
};

const cookieDiSessione = async () => {
  const token = await encode({
    token: { sub: UTENTE, id: UTENTE },
    secret: SEGRETO,
    salt: COOKIE,
    maxAge: 3600,
  });
  return `${COOKIE}=${token}`;
};

const pngVero = async () => {
  const dati = await sharp({
    create: { width: 1216, height: 688, channels: 3, background: { r: 9, g: 18, b: 36 } },
  })
    .png()
    .toBuffer();
  return `data:image/png;base64,${dati.toString("base64")}`;
};

const chiama = async (corpo, cookie) => {
  const risposta = await fetch(ROTTA, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(corpo),
  });
  const testo = await risposta.text();
  let json = {};
  try {
    json = JSON.parse(testo);
  } catch {
    /* la rotta puo' rispondere non-JSON su un rifiuto del framework */
  }
  return { stato: risposta.status, corpo: json, grezzo: testo.slice(0, 200) };
};

/** Nessun caso deve arrivare a chi conserva. */
const nonHaScritto = (r, dove) => {
  check(r.stato !== 200, `${dove}: non risponde 200 (sarebbe arrivata alla conservazione)`);
  check(r.stato !== 503, `${dove}: non risponde 503 (sarebbe arrivata alla conservazione)`);
};

console.log(`\n── RIPROVA CONTRO L'APPLICAZIONE NEXT VERA · ${ROTTA} ──\n`);

const immagine = await pngVero();
const cookie = await cookieDiSessione();

// ── (a) CONTROLLO POSITIVO: senza cookie si deve fermare l'autenticazione ────
// Se questo fosse 404 la rotta non sarebbe montata dove crediamo, e tutto il
// resto del file non misurerebbe niente. Se fosse 400, vorrebbe dire che si
// guarda il corpo prima di sapere chi chiede.
{
  const r = await chiama(
    { ricevuta: randomUUID(), data: immagine, prompt: "un faro sulla scogliera" },
    "",
  );
  check(r.stato === 401, `senza cookie: 401 (arrivato ${r.stato}) — la rotta c'e' e verifyAuth() morde`);
  check(r.stato !== 404, `la rotta e' montata sotto /api (arrivato ${r.stato})`);
  nonHaScritto(r, "senza cookie");
}

// ── (b) IL CASO DELLA VOCE: autenticato, PNG valido, ricevuta inventata ──────
// E' l'attacco che la ricevuta esiste per chiudere, chiesto all'endpoint vero.
{
  const r = await chiama(
    { ricevuta: randomUUID(), data: immagine, prompt: "un faro sulla scogliera" },
    cookie,
  );
  check(r.stato === 400, `UUID fresco al posto della ricevuta: 400 (arrivato ${r.stato})`);
  check(
    r.corpo?.error === "ricevuta-non-valida",
    `e lo dice: error=${JSON.stringify(r.corpo?.error)} motivo=${JSON.stringify(r.corpo?.motivo)}`,
  );
  check(r.corpo?.ok !== true, "e non dichiara di essere riuscita");
  nonHaScritto(r, "UUID fresco");
}

// ── (c) un gettone della forma giusta ma firmato da nessuno ──────────────────
{
  const r = await chiama(
    { ricevuta: "cGF5bG9hZC1pbnZlbnRhdG8.ZmlybWEtaW52ZW50YXRh", data: immagine, prompt: "x" },
    cookie,
  );
  check(r.stato === 400, `gettone inventato con due parti: 400 (arrivato ${r.stato})`);
  nonHaScritto(r, "gettone inventato");
}

// ── (d) il vecchio campo `chiave` non autorizza piu' niente ──────────────────
{
  const r = await chiama(
    { chiave: "6c7f2f7a-5f5b-4a5e-9f1a-2b3c4d5e6f70", data: immagine, prompt: "x" },
    cookie,
  );
  check(r.stato === 400, `vecchio campo «chiave»: 400 (arrivato ${r.stato})`);
  nonHaScritto(r, "vecchio campo chiave");
}

console.log(`\n═══ ${totale - esiti.length}/${totale} verifiche superate ═══`);
if (esiti.length) {
  console.log("\nFALLITE:");
  for (const m of esiti) console.log(`  · ${m}`);
  process.exit(1);
}
