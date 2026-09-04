// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 75 — LE CHIAVI DELL'ERRORE ESISTONO OVUNQUE.
//
// Il blocco errore della pagina editor mostra editor.aperturaFallita e
// editor.tornaAllaHome: le due chiavi devono esistere nel fallback sincrono
// en.ts (la fonte: la pagina editor le legge senza importare en-editor intero,
// per non gonfiare la rotta oltre il tetto) e in tutti i 36 dizionari lingua — chi le aggiunge a metà delle
// lingue lascia l'utente con la chiave grezza a schermo.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

const DIR = join(process.cwd(), "src", "lib", "i18n");
const CHIAVI = ["editor.aperturaFallita", "editor.tornaAllaHome"];

const en = readFileSync(join(DIR, "en.ts"), "utf8");
const lingue = readdirSync(DIR)
  .filter((f) => /^[a-z]{2}\.ts$/.test(f) && f !== "en.ts")
  .map((f) => f.replace(".ts", ""));

describe("le chiavi dell'errore di apertura (voce 287, incarico 75)", () => {
  it("en.ts dichiara entrambe le chiavi", () => {
    for (const chiave of CHIAVI) {
      assert.ok(
        en.includes(`"${chiave}"`),
        `en.ts non dichiara ${chiave}`,
      );
    }
  });

  it("tutte le lingue dichiarate hanno entrambe le chiavi", () => {
    for (const lang of lingue) {
      const d = readFileSync(join(DIR, `${lang}.ts`), "utf8");
      for (const chiave of CHIAVI) {
        assert.ok(d.includes(`"${chiave}"`), `${lang}.ts non dichiara ${chiave}`);
      }
    }
  });

  it("il blocco errore legge le chiavi (nessun inglese residuo nel blocco)", () => {
    // il blocco errore vive nel componente dinamico: la pagina non importa
    // il motore i18n, così il primo carico della rotta resta sotto tetto.
    const blocco = readFileSync(
      join(
        process.cwd(),
        "src",
        "app",
        "editor",
        "[projectId]",
        "blocco-errore-apertura.tsx",
      ),
      "utf8",
    );
    const pagina = readFileSync(
      join(process.cwd(), "src", "app", "editor", "[projectId]", "page.tsx"),
      "utf8",
    );
    assert.ok(
      !pagina.includes("Failed to fetch project") &&
        !blocco.includes("Failed to fetch project"),
      "il letterale inglese è ancora nel JSX",
    );
    assert.ok(blocco.includes('t("editor.aperturaFallita")'));
    assert.ok(blocco.includes('t("editor.tornaAllaHome")'));
    assert.ok(
      pagina.includes("blocco-errore-apertura"),
      "la pagina non monta il blocco errore dinamico",
    );
  });
});
