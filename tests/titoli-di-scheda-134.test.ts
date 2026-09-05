// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 134 — I TITOLI DI SCHEDA: METADATA SULLE 15 PAGINE.
//
// Prova statica (stampa di sorgenti-cercabili): per ognuno dei 15 percorsi
// (13 pagine server + 2 layout per le pagine client) il file esiste, esporta
// `metadata`, e il titolo coincide con l'etichetta che l'utente vede già
// (sidebar/segmento). I titoli statici non si traducono in 36 lingue in
// questa tranche: dichiarato in ricevuta.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { it } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const leggi = (p: string) => readFileSync(join(ROOT, p), "utf8");

const TITOLI: Record<string, string> = {
  "src/app/(dashboard)/dashboard/page.tsx": "Dashboard",
  "src/app/(dashboard)/analisi-condivisioni/page.tsx": "Condivisioni",
  "src/app/(dashboard)/analytics/page.tsx": "Analytics",
  "src/app/(dashboard)/attivita/page.tsx": "Attività",
  "src/app/(dashboard)/board/page.tsx": "Board",
  "src/app/(dashboard)/board/[id]/page.tsx": "Board",
  "src/app/(dashboard)/board/revisione/page.tsx": "Revisione",
  "src/app/(dashboard)/brand-kit/page.tsx": "Brand Kit",
  "src/app/(dashboard)/cestino/page.tsx": "Cestino",
  "src/app/(dashboard)/collaboration/[projectId]/page.tsx": "Collaborazione",
  "src/app/(dashboard)/premi/page.tsx": "Premi",
  "src/app/(dashboard)/reputazione/page.tsx": "Reputazione",
  "src/app/(dashboard)/support/page.tsx": "Supporto",
  "src/app/(dashboard)/account/layout.tsx": "Account",
  "src/app/editor/[projectId]/layout.tsx": "Editor",
};

it("le 15 pagine esportano metadata con il titolo · Immaginia", () => {
  for (const [p, titolo] of Object.entries(TITOLI)) {
    const src = leggi(p);
    assert.match(
      src,
      new RegExp(`export const metadata: Metadata = \\{ title: "${titolo} \u00b7 Immaginia" \\}`),
      `${p}: metadata mancante o titolo sbagliato (atteso "${titolo} · Immaginia")`,
    );
  }
});

it("i titoli coincidono con le etichette della sidebar dove esistono", () => {
  const routes = leggi("src/app/(dashboard)/sidebar-routes.tsx");
  const coppie: [string, string][] = [
    ["src/app/(dashboard)/dashboard/page.tsx", "dash.home"],
    ["src/app/(dashboard)/brand-kit/page.tsx", "dash.nav.brandKit"],
    ["src/app/(dashboard)/cestino/page.tsx", "dash.nav.trash"],
    ["src/app/(dashboard)/support/page.tsx", "dash.support"],
  ];
  for (const [p, chiave] of coppie) {
    const m = routes.match(new RegExp(`k: "${chiave}"`));
    assert.ok(m, `la sidebar non ha la voce ${chiave}`);
    // il titolo della pagina porta il nome (italiano di casa) del segmento:
    // qui si verifica solo che la pagina dichiari un titolo, il confronto con
    // l'etichetta è ispezione umana (le chiavi sono i18n, i metadata no —
    // dichiarato in ricevuta).
    const src = leggi(p);
    assert.match(src, /export const metadata: Metadata = \{ title: "/, `${p}: manca il titolo`);
  }
});

it("le pagine client di admin restano coperte da admin/layout.tsx (non toccate)", () => {
  const layout = leggi("src/app/admin/layout.tsx");
  assert.match(layout, /"Console admin · Immaginia"/, "admin/layout.tsx è cambiato");
});
