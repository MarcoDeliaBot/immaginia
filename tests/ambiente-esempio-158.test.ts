import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// IL CANCELLO DELLE VARIABILI D'AMBIENTE (incarico 158).
//
// Ogni `process.env.X` letto in `src/**` deve essere DICHIARATO:
//   · in `.env.example` (nome =, col valore vuoto o segnaposto), oppure
//   · nell'elenco ESCLUSE qui sotto, con il perché (variabili che la
//     piattaforma fornisce da sé e che in un esempio non hanno senso).
// Chi aggiunge una variabile senza dichiararla vede questo cancello arrossire
// col nome della variabile e con i file che la leggono.
//
// Lo stesso cancello pretende che docs/AMBIENTE.md abbia una riga di tabella
// per ogni nome letto: la tabella è la ricevuta leggibile di Marco.
//
// ⚠️ Legge SOLO NOMI: mai valori (PARTE 3 — i valori veri stanno in `.env` di
// Marco e nel pannello Vercel).
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const RADICE = join(QUI, "..");
const SRC = join(RADICE, "src");

/** Le esclusioni DICHIARATE: variabili che la piattaforma fornisce da sé.
 *  Aggiungerne una senza il perché è la via del falso verde. */
const ESCLUSE: Array<{ nome: string; perché: string }> = [
  {
    nome: "NODE_ENV",
    perché:
      "la imposta Next/Vercel (development/production): non è configurazione di Marco",
  },
  {
    nome: "VERCEL",
    perché: "la imposta Vercel sui deploy: accende Analytics solo sul deploy vero",
  },
  {
    nome: "VERCEL_GIT_COMMIT_SHA",
    perché: "la imposta Vercel a ogni build: è la revisione che /health riferisce",
  },
];

const nomiEsclusi = ESCLUSE.map((e) => e.nome);

function scansiona(dir: string, trovati: Map<string, Set<string>>): void {
  for (const voce of readdirSync(dir)) {
    const pieno = join(dir, voce);
    if (statSync(pieno).isDirectory()) {
      scansiona(pieno, trovati);
      continue;
    }
    if (!/\.(ts|tsx)$/.test(voce)) continue;
    const testo = readFileSync(pieno, "utf8");
    for (const m of testo.matchAll(/process\.env\.([A-Z_0-9]+)/g)) {
      if (!trovati.has(m[1])) trovati.set(m[1], new Set());
      trovati.get(m[1])?.add(pieno.slice(RADICE.length + 1));
    }
  }
}

const nomiLetti = new Map<string, Set<string>>();
scansiona(SRC, nomiLetti);

const nomiEsempio = (): Set<string> =>
  new Set(
    readFileSync(join(RADICE, ".env.example"), "utf8")
      .split("\n")
      .map((r) => /^([A-Z_0-9]+)=/.exec(r)?.[1])
      .filter((n): n is string => Boolean(n)),
  );

const righeTabella = (testo: string): Set<string> =>
  new Set([...testo.matchAll(/^\| `([A-Z_0-9]+)` \|/gm)].map((m) => m[1]));

// La sezione rito/prove usa lo stesso formato di tabella: il conto della
// tabella applicativa si fa solo sulla parte che la precede.
const parteApplicativa = (testo: string): string =>
  testo.split("## Le variabili del rito e delle prove")[0];

describe("ambiente (158): il cancello — src e .env.example non divergono", () => {
  test("ogni variabile letta in src è in .env.example o nelle escluse", () => {
    const esempio = nomiEsempio();
    const mancanti: string[] = [];
    for (const [nome, file] of nomiLetti) {
      if (nomiEsclusi.includes(nome)) continue;
      if (!esempio.has(nome)) mancanti.push(`${nome} (letta in ${[...file].join(", ")})`);
    }
    assert.deepEqual(mancanti, [], `variabili non dichiarate in .env.example: ${mancanti.join("; ")}`);
  });

  test("nessuna esclusa senza il perché scritto", () => {
    for (const e of ESCLUSE) {
      assert.ok(e.perché.length >= 20, `${e.nome}: il perché dell'esclusione è troppo corto`);
    }
  });

  test("il file .env.example non perde nomi che aveva", () => {
    // il censimento del 5/9 misurava 82 dichiarazioni: se scendono, il cancello
    // vuole sapere chi le ha tolte e perché (regola: non si toglie nulla).
    const esempio = nomiEsempio();
    assert.ok(esempio.size >= 82, `l'.env.example ha ${esempio.size} nomi (il censimento era 82)`);
  });
});

describe("ambiente (158): docs/AMBIENTE.md torna col censimento", () => {
  const DOCUMENTO = parteApplicativa(
    readFileSync(join(RADICE, "docs", "AMBIENTE.md"), "utf8"),
  );

  test("una riga di tabella per ogni nome letto in src, né più né meno", () => {
    const righe = righeTabella(DOCUMENTO);
    assert.equal(
      righe.size,
      nomiLetti.size,
      `la tabella ha ${righe.size} righe ma src ne legge ${nomiLetti.size}`,
    );
    for (const nome of nomiLetti.keys()) {
      assert.ok(righe.has(nome), `manca la riga di ${nome} in docs/AMBIENTE.md`);
    }
  });

  test("le variabili di piattaforma sono nell'elenco delle escluse del documento", () => {
    for (const e of ESCLUSE) {
      assert.ok(
        DOCUMENTO.includes(`\`${e.nome}\``),
        `l'esclusa ${e.nome} non è documentata in docs/AMBIENTE.md`,
      );
    }
  });
});
