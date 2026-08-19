import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import test from "node:test";

import {
  apreIlPannello,
  decidiAccessoPannello,
  RUOLO_DEL_PANNELLO,
} from "@/lib/ruoli-pannello";

// ─────────────────────────────────────────────────────────────────────────────
// SOLO IL SUPERUSER APRE IL PANNELLO (voce 157, 17/8)
//
// Marco, il 16/8: «Solo il super user deve avere accesso al pannello di
// controllo /Admin.»
//
// ── COSA C'ERA PRIMA, MISURATO ──
// I ruoli erano tre — `user`, `admin`, `superuser` — e il secondo apriva la
// console. Un `admin` leggeva l'elenco completo degli utenti CON LE EMAIL
// (`/api/admin/users-list`, 500 righe) e il contenuto di QUALUNQUE progetto
// (`/api/admin/projects/:id/preview`): 37 rotte in tutto. E `claim-superuser`
// era aperta a lui, cioe' era una scala verso l'alto.
//
// ── PERCHE' UNA PROVA SUL TESTO E NON SOLO A RUNTIME ──
// Perche' il difetto non era una funzione sbagliata: era la STESSA regola
// scritta a mano in cinque posti diversi. Una prova a runtime del singolo
// controllo resterebbe verde mentre uno degli altri quattro riapre la porta —
// e' andata esattamente cosi' per un mese. Quello che va vietato e' la copia,
// e la copia si vede solo leggendo il sorgente.
//
// ⚠️ IL DIVIETO E' STRETTO APPOSTA: guarda `=== "admin"`, non `"superuser"`.
// Il confronto col ruolo `superuser` compare legittimamente anche dove NON si
// decide un accesso — il badge SUPER nella tabella utenti, la protezione del
// capo in `set-role` — e vietarlo in blocco avrebbe costretto a un elenco di
// eccezioni, cioe' alla stessa fragilita' di prima. Qui si vieta la sola cosa
// che questa voce deve rendere impossibile: che il ruolo `admin` torni a
// contare qualcosa.
// ─────────────────────────────────────────────────────────────────────────────

const RADICE = new URL("../src/", import.meta.url).pathname;

/** Il sorgente senza commenti: le spiegazioni nominano cio' che vietano. */
const senzaCommenti = (s: string) =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const sorgenti = (cartella: string): string[] =>
  readdirSync(cartella, { withFileTypes: true }).flatMap((voce) => {
    const percorso = join(cartella, voce.name);
    if (voce.isDirectory()) return sorgenti(percorso);
    return /\.tsx?$/.test(voce.name) ? [percorso] : [];
  });

test("nessun punto di `src/` decide un accesso guardando il ruolo «admin»", () => {
  const colpevoli = sorgenti(RADICE)
    .map((percorso) => ({
      file: relative(RADICE, percorso).replace(/\\/g, "/"),
      righe: senzaCommenti(readFileSync(percorso, "utf8"))
        .split(/\n/)
        .map((riga, i) => ({ riga: riga.trim(), n: i + 1 }))
        .filter(({ riga }) => /[!=]==\s*"admin"/.test(riga)),
    }))
    .filter(({ righe }) => righe.length > 0);

  assert.deepEqual(
    colpevoli.map((c) => `${c.file}:${c.righe.map((r) => r.n).join(",")}`),
    [],
    "il ruolo «admin» non deve piu' aprire niente: la domanda «chi apre il " +
      "pannello?» ha una risposta sola, in src/lib/ruoli-pannello.ts",
  );
});

// ── E LA RISPOSTA UNICA, provata da sola ────────────────────────────────────
test("apre il pannello solo il superuser", () => {
  assert.equal(apreIlPannello("superuser"), true);
  assert.equal(apreIlPannello("admin"), false, "l'admin non entra piu'");
  assert.equal(apreIlPannello("user"), false);
  assert.equal(apreIlPannello(null), false, "anonimo = come un admin: fuori");
  assert.equal(apreIlPannello(undefined), false);
  assert.equal(apreIlPannello(""), false);
  assert.equal(RUOLO_DEL_PANNELLO, "superuser");
});

test("la pagina si apre al superuser, si chiude a tutti gli altri", () => {
  assert.equal(decidiAccessoPannello("superuser", true), "superuser");
  assert.equal(decidiAccessoPannello("admin", true), "vietato");
  assert.equal(decidiAccessoPannello("user", true), "vietato");
  assert.equal(decidiAccessoPannello(null, true), "vietato");
});

test("finche' NESSUN superuser esiste, la porta dell'avvio resta aperta", () => {
  // ⚠️ Senza questo caso il prodotto non si installa piu': a database vuoto la
  // colonna `role` non esiste, quindi nessuno e' superuser, quindi nessuno
  // potrebbe aprire la pagina da cui si crea il primo superuser con la chiave
  // ADMIN_SETUP_KEY. La porta si richiude DA SOLA appena il primo capo esiste.
  assert.equal(decidiAccessoPannello(null, false), "bootstrap");
  assert.equal(decidiAccessoPannello("admin", false), "bootstrap");
  assert.equal(
    decidiAccessoPannello("superuser", false),
    "superuser",
    "il superuser entra comunque, non passa dall'avvio",
  );
});
