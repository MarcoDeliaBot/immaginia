// ─────────────────────────────────────────────────────────────────────────────
// check-conteggi — i conteggi testuali NON muoiono con la build (103)
//
// ── PERCHÉ ESISTE ──
// I conteggi testuali (`as any`, `@ts-ignore`, `eslint-disable`) stanno nello
// stesso cancello dei pesi in byte, che vuole la build. Quando la build muore
// per heap — tre volte il giorno prima dell'incarico 103 — anche i conteggi
// non escono, e l'84 li ha misurati a mano dichiarando la deviazione. Questo
// script fa SOLO i conteggi: niente build, due secondi.
//
// ── COME RESTA LO STESSO NUMERO DEL PROVVINCIALE ──
// Regex e TETTI non sono copiati: sono ESTRATTI a runtime dal sorgente di
// `check-quality-budgets.mjs`, dalle sue righe `check("...", count(/.../g), N)`.
// Chi cambia una regex o un tetto nel provvinciale cambia anche qui, senza
// doverselo ricordare — due cancelli che danno numeri diversi sono peggio di
// nessun cancello. Se l'estrazione non trova le righe (perché qualcuno ne ha
// cambiata la FORMA), questo script esce rosso urlando, non inventa numeri:
// quella sarebbe la condizione di arresto 1 dell'incarico, e va a chi
// modifica il provvinciale, non qui.
//
// Aggancio a `npm run check`: in ricevuta — PRIMA di `test:budgets`, così i
// conteggi escono anche se la build muore dopo.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = process.env.CONTEGGI_ROOT ?? process.cwd();
const sorgenteProvinciale = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "check-quality-budgets.mjs"),
  "utf8",
);

// La forma delle righe del provvinciale: check("etichetta", count(/re/flags), tetto);
const RIGA = /^check\("([^"]+)", count\((\/(?:[^/\\]|\\.)+\/[a-z]*)\), (\d+)\);/gm;
const metri = [...sorgenteProvinciale.matchAll(RIGA)].map((m) => ({
  etichetta: m[1],
  re: new RegExp(m[2].slice(1, m[2].lastIndexOf("/")), m[2].slice(m[2].lastIndexOf("/") + 1)),
  tetto: Number(m[3]),
}));

if (metri.length === 0) {
  console.error(
    "✗ nessuna riga `check(\"...\", count(/…/), N)` estraibile da check-quality-budgets.mjs: la forma è cambiata — aggiornare QUESTO script, non inventare numeri.",
  );
  process.exit(2);
}

// STESSA BASE DEL PROVINCIALE: solo `src/**/*.{ts,tsx}`, concatenati con "\n".
const walk = (dir) =>
  readdirSync(dir).flatMap((entry) => {
    const assoluto = join(dir, entry);
    return statSync(assoluto).isDirectory() ? walk(assoluto) : [assoluto];
  });
const sorgente = walk(join(root, "src"))
  .filter((f) => /\.(ts|tsx)$/.test(f))
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");

const falliti = [];
for (const m of metri) {
  const n = sorgente.match(m.re)?.length ?? 0;
  const ok = n <= m.tetto;
  console.log(`${ok ? "PASS" : "FAIL"} · ${m.etichetta}: ${n} / ${m.tetto}`);
  if (!ok) falliti.push(m.etichetta);
}

if (falliti.length) {
  console.error(`✗ ${falliti.length} conteggi sopra tetto: ${falliti.join(", ")}`);
  process.exit(1);
}
console.log("✓ conteggi testuali sotto tetto (senza build — stessa misura di test:budgets per costruzione)");
