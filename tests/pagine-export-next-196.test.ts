// ─────────────────────────────────────────────────────────────────────────────
// IL CANCELLO SUGLI EXPORT DELLE PAGINE (incarico 196, commit 2).
//
// Un file `page.tsx` / `layout.tsx` di Next può esportare SOLO i nomi che il
// framework riconosce (default, metadata, generateMetadata…). Ogni altro
// export è un errore di tipo che SOLO `next build` vede — typecheck ed eslint
// passano lo stesso, ed è così che la 181 consegnò con i gate verdi e la build
// di produzione rossa (5/9: `RIGHE_MASSIME` esportato da page.tsx).
//
// Qui si pretende che ogni export nominato di ogni pagina e layout stia nella
// lista di Next. `export type` e `export interface` sono a parte: si cancellano
// alla compilazione e non arrivano al controllo di Next.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

const RADICE = join(import.meta.dirname, "..");

const AMMESSE_PAGE = new Set([
  "default", "metadata", "generateMetadata", "viewport", "generateViewport",
  "dynamic", "dynamicParams", "revalidate", "fetchCache", "runtime",
  "preferredRegion", "maxDuration", "generateStaticParams",
]);
const AMMESSE_LAYOUT = new Set([...AMMESSE_PAGE].filter((n) => n !== "generateStaticParams"));

/** Estrae i nomi esportati (runtime) da un sorgente, con la riga di ciascuno. */
export const estraiEsportazioni = (testo: string): Array<{ nome: string; riga: number }> => {
  const trovati: Array<{ nome: string; riga: number }> = [];
  const righe = testo.split(/\r?\n/);
  righe.forEach((riga, indice) => {
    const numero = indice + 1;
    if (/^\s*export\s+default\b/.test(riga)) return; // default: ammesso sempre
    if (/^\s*export\s+(type|interface)\b/.test(riga)) return; // cancellati a compile
    const nominato = /^\s*export\s+(?:const|let|var|async\s+function|function|class)\s+([A-Za-z0-9_$]+)/.exec(riga);
    if (nominato) {
      trovati.push({ nome: nominato[1], riga: numero });
      return;
    }
    // `export { a, b as c }`: l'nome esportato è quello PRIMA di `as`
    const parentesi = /^\s*export\s*\{([^}]*)\}/.exec(riga);
    if (parentesi) {
      for (const pezzo of parentesi[1].split(",")) {
        const nome = pezzo.trim().split(/\s+as\s+/)[0].trim();
        if (nome && /^[A-Za-z0-9_$]+$/.test(nome)) trovati.push({ nome, riga: numero });
      }
    }
  });
  return trovati;
};

const raccogli = (dir: string, acc: string[] = []): string[] => {
  for (const nome of readdirSync(dir)) {
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) {
      if (nome === "node_modules" || nome.startsWith(".next") || nome.startsWith(".")) continue;
      raccogli(p, acc);
    } else if (nome === "page.tsx" || nome === "layout.tsx") acc.push(p);
  }
  return acc;
};

describe("il cancello sugli export delle pagine (196)", () => {
  it("ogni page.tsx e layout.tsx esporta solo nomi che Next riconosce", () => {
    const file = raccogli(join(RADICE, "src", "app"));
    assert.ok(file.length > 50, `pagine trovate troppo poche (${file.length}): il raccoglitore è rotto?`);
    const violazioni: string[] = [];
    for (const f of file) {
      const relativo = f.slice(RADICE.length + 1).replace(/\\/g, "/");
      const ammesse = f.endsWith("layout.tsx") ? AMMESSE_LAYOUT : AMMESSE_PAGE;
      for (const { nome, riga } of estraiEsportazioni(readFileSync(f, "utf8"))) {
        if (!ammesse.has(nome)) {
          violazioni.push(`${relativo}:${riga} esporta «${nome}» — non è un export che Next riconosce`);
        }
      }
    }
    assert.deepEqual(violazioni, [], `export non ammessi (la build di produzione li rifiuta):\n  ${violazioni.join("\n  ")}`);
  });

  it("controllo positivo: una fixture con export arbitrario diventa rossa col nome", () => {
    const fixture = 'export const X = 1;\nexport const metadata = { title: "ok" };\n';
    const estratte = estraiEsportazioni(fixture).filter(({ nome }) => !AMMESSE_PAGE.has(nome));
    assert.deepEqual(
      estratte.map(({ nome }) => nome),
      ["X"],
      "la sonda non vede l'export arbitrario: il cancello è cieco",
    );
  });
});
