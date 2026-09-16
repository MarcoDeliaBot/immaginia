import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import * as React from "react";
import { SegnoPro } from "../src/components/segno-pro";

// Il transpilatore delle prove compila il JSX della componente in forma
// classica (React.createElement): gli si dà il React in scope globale.
(globalThis as unknown as { React: unknown }).React = React;

// ─────────────────────────────────────────────────────────────────────────────
// IL SEGNO PRO (161): una gemma, un componente solo.
//
// 15/9 (incarico «le corone residue»): le due eccezioni dichiarate qui
// sotto (account e sidebar-routes) sono CHIUSE — il cricchetto non ne
// ammette più nessuna.
//
// La resa è provata con renderToStaticMarkup (react-dom/server): niente
// browser, niente canvas — il markup della Gem parla da solo.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const RADICE = join(QUI, "..");
const SRC = join(RADICE, "src");

function scansiona(dir: string, dentro: Array<string> = []): Array<string> {
  for (const voce of readdirSync(dir)) {
    const pieno = join(dir, voce);
    if (statSync(pieno).isDirectory()) dentro.push(...scansiona(pieno));
    else if (/\.(ts|tsx)$/.test(voce)) dentro.push(pieno);
  }
  return dentro;
}

const fileSrc = scansiona(SRC);

describe("segno-pro (161): il cricchetto statico", () => {
  test("Crown di lucide: ZERO occorrenze in src (le due eccezioni del 6/9 chiuse il 15/9)", () => {
    // 15/9 (incarico «le corone residue»): le due eccezioni dichiarate qui
    // sotto — account/page.tsx e sidebar-routes.tsx — sono state CHIUSE:
    // l'account porta la gemma (SegnoPro) e la sidebar usa Gem per
    // l'invito «Passa a Pro». Il cricchetto ora non ammette eccezioni:
    // si guarda l'import E l'uso JSX — una corona senza import sarebbe
    // comunque una corona.
    const conCrown = fileSrc.filter((f) => {
      const t = readFileSync(f, "utf8");
      return (
        /import \{[^}]*\bCrown\b[^}]*\} from "lucide-react"/.test(t) || /<Crown\b/.test(t)
      );
    });
    assert.deepEqual(
      conCrown,
      [],
      "il vecchio segno è ricomparso: sostituirlo con SegnoPro (o Gem per le CTA di invito)",
    );
  });

  test("SegnoPro è il segno: usato in almeno sei file più la sua casa", () => {
    let usi = 0;
    for (const f of fileSrc) {
      const n = readFileSync(f, "utf8").split("SegnoPro").length - 1;
      usi += n;
    }
    assert.ok(usi >= 8, `SegnoPro compare ${usi} volte (attese almeno 8 fra uso e import)`);
  });

  test("il giallo bocciato (#F5B301) non esiste più in src", () => {
    for (const f of fileSrc) {
      assert.ok(!readFileSync(f, "utf8").includes("#F5B301"), `${f} porta ancora il giallo bocciato`);
    }
  });

  test("il token --segno-pro esiste chiaro e scuro in globals.css", () => {
    const css = readFileSync(join(SRC, "app", "globals.css"), "utf8");
    assert.match(css, /--segno-pro: #C9971B;/, "manca il token chiaro");
    assert.match(css, /--segno-pro: #E2BC51;/, "manca il token scuro");
  });

  test("la chiave pro.etichetta è in tutti e 36 i dizionari", () => {
    const i18n = join(SRC, "lib", "i18n");
    let dizionari = 0;
    for (const voce of readdirSync(i18n)) {
      if (!/^[a-z]{2}\.ts$/.test(voce)) continue;
      dizionari += 1;
      const testo = readFileSync(join(i18n, voce), "utf8");
      assert.ok(testo.includes('"pro.etichetta"'), `manca pro.etichetta in ${voce}`);
    }
    assert.equal(dizionari, 36, `i dizionari devono essere 36: trovati ${dizionari}`);
  });
});

describe("segno-pro (161): la resa delle tre taglie", () => {
  const taglie: Array<[string, number]> = [["s", 12], ["m", 16], ["l", 20]];
  for (const [taglia, px] of taglie) {
    test(`taglia ${taglia}: la gemma è ${px} px, solo contorno, colore del token, con nome`, () => {
      const markup = renderToStaticMarkup(createElement(SegnoPro, { taglia: taglia as "s" | "m" | "l" }));
      assert.ok(markup.includes(`width="${px}"`), `manca la larghezza ${px}`);
      assert.ok(markup.includes(`height="${px}"`), `manca l'altezza ${px}`);
      assert.ok(markup.includes('fill="none"'), "la gemma non deve essere riempita");
      assert.ok(markup.includes('stroke-width="2"'), "manca il tratto 2");
      assert.ok(markup.includes("text-[var(--segno-pro)]"), "manca il colore del token");
      assert.ok(markup.includes("aria-label"), "manca il nome per lo screen reader");
    });
  }

  test("il colore non è più il giallo pieno delle corone", () => {
    const markup = renderToStaticMarkup(createElement(SegnoPro, { taglia: "m" }));
    assert.ok(!markup.includes("fill-yellow-500"), "resta il giallo pieno delle corone bocciate");
    assert.ok(!markup.includes("text-yellow-500"), "resta il giallo del tratto bocciato");
  });
});
