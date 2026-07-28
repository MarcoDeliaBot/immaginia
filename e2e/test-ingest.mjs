import { BASE_URL } from "./e2e-base.mjs";
// FABBRICA TEMPLATE — POST /api/templates/ingest (A11 della lista).
// Qui verifichiamo i percorsi PRE-DB (autenticazione + validazione), che sono
// la superficie esposta a n8n. Il percorso di successo scrive nel database:
// in sandbox il driver neon-http non è collegabile a un postgres locale,
// quindi quel tratto usa lo STESSO pattern drizzle già in produzione
// (social.ts use/:id) e viene esercitato dal primo ingest reale di n8n.
// Prerequisito: il server è avviato con ADMIN_SETUP_KEY=chiave-test-ingest.

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

const BASE = `${BASE_URL}/api/templates/ingest`;
const KEY = "chiave-test-ingest";
const good = {
  name: "Template di prova",
  width: 1080,
  height: 1350,
  json: JSON.stringify({ objects: [] }),
};

const post = (body, headers = {}) =>
  fetch(BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

try {
  // 1) senza chiave e senza sessione → porta chiusa
  let r = await post(good);
  check(r.status === 401, `senza chiave risponde 401 (ricevuto ${r.status})`);

  // 2) chiave SBAGLIATA → porta chiusa
  r = await post(good, { "X-Admin-Key": "chiave-sbagliata" });
  check(r.status === 401, `con chiave sbagliata risponde 401 (${r.status})`);

  // 3) chiave giusta ma body invalido (width stringa) → 400 dal validatore
  r = await post({ ...good, width: "larghissimo" }, { "X-Admin-Key": KEY });
  check(r.status === 400, `body invalido → 400 zod (${r.status})`);

  // 4) chiave giusta ma json NON parsabile → 422 invalid-json (pre-DB)
  r = await post({ ...good, json: "{non-json" }, { "X-Admin-Key": KEY });
  let j = await r.json().catch(() => ({}));
  check(r.status === 422 && j.error === "invalid-json", `json corrotto → 422 invalid-json (${r.status} ${j.error})`);

  // 5) chiave giusta ma thumbnail non-immagine → 422 invalid-thumbnail (pre-DB)
  r = await post({ ...good, thumbnailUrl: "javascript:alert(1)" }, { "X-Admin-Key": KEY });
  j = await r.json().catch(() => ({}));
  check(r.status === 422 && j.error === "invalid-thumbnail", `thumbnail malevola → 422 invalid-thumbnail (${r.status} ${j.error})`);

  // 6) metodo GET sull'ingest → non esiste (404)
  r = await fetch(BASE);
  check(r.status === 404, `GET /ingest → 404 (${r.status})`);
} catch (e) {
  check(false, "eccezione: " + (e?.message || e));
}

console.log(`\n${failures.length ? "✗" : "✓"} ingest: ${total - failures.length}/${total}`);
process.exit(failures.length ? 1 : 0);
