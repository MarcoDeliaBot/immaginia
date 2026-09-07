// ─────────────────────────────────────────────────────────────────────────────
// IL CANCELLO DELLE CHIAVI i18n MAI LETTE (incarico 87, flusso B).
//
// `en.ts` è il dizionario di riferimento: ogni sua chiave è una promessa di
// testo a qualcuno. Quando una superficie smette di usare una chiave e
// nessuno la toglie, resta lì per sempre — e qualcuno rifarà questo lavoro
// fra sei mesi (l'1/9 e l'incarico 87 l'hanno fatto per `media.tab.icons` e
// `media.tab.shapes`).
//
// ── COSA FA ──
// 1. dichiara: le chiavi di `src/lib/i18n/en.ts` (il dizionario di riserva
//    sincrono, quello che ogni pagina scarica);
// 2. raccoglie le stringhe letterali DAI LETTORI: tutto `src/` (fuori dai
//    dizionari) e `e2e/`;
// 3. è rossa nominando le chiavi dichiarate che nessun lettore cita.
//
// ── LE CHIAVI COMPOSTE A RUNTIME: strada (a) ──────────────────────────────
// Alcune chiavi non appaiono mai letterali: `t(\`decor.cat.${id}\`)` compone
// col dato. Una prova ingenua le conterebbe tutte morte e sarebbe rossa per
// sempre. Scelta: strada (a) — si raccolgono le TESTE dei template literal
// (`prefisso.${`) e tutta la famiglia del prefisso è «letta». È larghina
// (un prefisso composto copre chiavi forse inesistenti) ma non è mai rossa
// a torto: e una prova rossa a torto viene disattivata, non rispettata.
//
// ── LE ECCEZIONI DICHIARATE ALLA NASCITA ──────────────────────────────────
// Al primo giro la prova ha trovato le chiavi in ECCEZIONI: sono morte anche
// loro, ma l'incarico 87 vietava di cancellarle (si elencano, decide il
// Cervello). Una chiave NUOVA morta non sta in lista: la prova arrossisce
// col suo nome.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const RADICE = join(dirname(fileURLToPath(import.meta.url)), "..");
const leggi = (p: string) => readFileSync(join(RADICE, p), "utf8");

const raccogliFile = (dir: string, out: string[] = []): string[] => {
  for (const e of readdirSync(join(RADICE, dir), { withFileTypes: true })) {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) raccogliFile(rel, out);
    else if (/\.(ts|tsx|mjs|js)$/.test(e.name)) out.push(rel);
  }
  return out;
};

// 1. LE CHIAVI DICHIARATE: en.ts, il dizionario di riferimento sincrono.
const dichiarate = [
  ...leggi("src/lib/i18n/en.ts").matchAll(/^\s*"([^"]+)":/gm),
].map((m) => m[1]);

// 2. I LETTORI: tutto src/ FUORI dai dizionari, più e2e/. Le chiavi delle
//    superfici stanno nei letterali del codice, non nei commenti.
const lettori = [
  ...raccogliFile("src").filter((f) => !f.startsWith("src/lib/i18n/")),
  ...raccogliFile("e2e"),
];
const unito = lettori.map((f) => leggi(f)).join("\n");

// 3. Le stringhe letterali dei lettori, e le teste dei template composti.
const letterali = new Set<string>();
for (const m of unito.matchAll(/"([^"\\\n]+)"/g)) letterali.add(m[1]);
for (const m of unito.matchAll(/'([^'\\\n]+)'/g)) letterali.add(m[1]);
const testeComposte = new Set<string>();
for (const m of unito.matchAll(/`([a-zA-Z0-9]+(?:\.[a-zA-Z0-9]+)*)\.\$\{/g)) {
  testeComposte.add(`${m[1]}.`);
}

const letta = (chiave: string): boolean => {
  if (letterali.has(chiave)) return true;
  for (const testa of testeComposte) if (chiave.startsWith(testa)) return true;
  return false;
};

// Le chiavi morte trovate ALLA NASCITA della prova (incarico 87): non
// cancellate per divieto, elencate per il Cervello. Ognuna col perché.
const ECCEZIONI: readonly string[] = [
  // ── Trovate morte ALLA NASCITA della prova (incarico 87, 2/9) ──────────
  // Non cancellate per divieto della lettera: le elenca la ricevuta e decide
  // il Cervello. Ognuna torna «viva» se una superficie inizia a leggerla, e
  // la terza prova di questo file chiede di togliere la riga dalla lista.
  "common.add",
  "common.save",
  "common.upload",
  "common.language",
  "common.areYouSure",
  "templates.empty",
  "templates.replaceWarning",
  "pro.manage",
  "toast.projectDeleted",
  "toast.projectCopied",
  "toast.imageFailed",
  "activity.title",
  "quality.score",
  "quality.check.thumb",
  "quality.check.named",
  "quality.check.vertical",
  "quality.nd",
  "elab.migliora",
  "rail.decor",
  "social.publish.view",
];

const morte = dichiarate.filter((k) => !letta(k));

describe("il cancello delle chiavi i18n mai lette", () => {
  it("la sonda vede i due mondi: una chiave letta e il dizionario pieno", () => {
    // controllo positivo: se la sonda non vede nulla, è rossa a torto per sempre.
    // ⚠️ La soglia è un sanity check, non un tetto: en.ts è il FALLBACK SINCRONO
    // e si assottiglia a ogni estrazione della voce 32 — il gruppo blogAi è
    // uscito col ribasso del 122 (4/9), en-blogai.ts è registrato in chiavi.ts.
    // Sotto le ~200 chiavi residue non c'è nulla di rotto: la sonda deve solo
    // dire «il dizionario c'è», quindi il margine resta largo.
    assert.ok(dichiarate.length > 150, `en.ts sembra vuoto (${dichiarate.length} chiavi)`);
    assert.ok(
      dichiarate.some((k) => k.startsWith("media.tab.") && letta(k)),
      "la canarina media.tab.photo non risulta letta: il raccoglitore è rotto",
    );
  });

  it("nessuna chiave dichiarata è mai letta da nessuna superficie", () => {
    const sconosciute = morte.filter((k) => !ECCEZIONI.includes(k));
    assert.deepEqual(
      sconosciute,
      [],
      `chiavi dichiarate e MAI LETTE (da cancellare o da dichiarare): ${sconosciute.slice(0, 20).join(", ")}`,
    );
  });

  it("le eccezioni dichiarate sono tutte ancora morte (se una torna viva, la lista è stantia)", () => {
    for (const k of ECCEZIONI) {
      assert.ok(
        dichiarate.includes(k) && !letta(k),
        `l'eccezione «${k}» non è più una chiave morta: togli la riga dalla lista`,
      );
    }
  });
});
