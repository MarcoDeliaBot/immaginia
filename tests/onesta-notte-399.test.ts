import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

import { CONTENUTI } from "../src/app/(marketing)/onesta/contenuti";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 294-r (LETTERA 399): LE SCHERMATE DELL'ONESTÀ, PRONTE PER LA NOTTE.
//
// La pagina è fissa chiara per decreto (229) — ma i suoi colori ora sono
// TOKEN dichiarati (--onesta-card/--onesta-bordo), così la voce 132 li
// accende senza toccare la pagina. Qui: la matematica del contrasto (WCAG,
// con la fusione dell'opacità) e le garanzie sul sorgente.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));

/** Contrasto WCAG 2.x fra due colori rgb [0-255], con fusione dell'opacità:
 * il `.perche` della pagina scrive a opacity .82 — il colore EFFETTIVO è la
 * fusione col fondo, non quello dichiarato. */
const luminanza = (rgb: readonly [number, number, number]): number => {
  const canale = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * canale(rgb[0]) + 0.7152 * canale(rgb[1]) + 0.0722 * canale(rgb[2]);
};

export const contrasto = (
  testo: readonly [number, number, number],
  fondo: readonly [number, number, number],
): number => {
  const l1 = luminanza(testo);
  const l2 = luminanza(fondo);
  const [chiara, scura] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (chiara + 0.05) / (scura + 0.05);
};

/** Fusione `testo a opacità α` sopra `fondo`. */
const fuso = (
  testo: readonly [number, number, number],
  alfa: number,
  fondo: readonly [number, number, number],
): [number, number, number] => [
  Math.round(testo[0] * alfa + fondo[0] * (1 - alfa)),
  Math.round(testo[1] * alfa + fondo[1] * (1 - alfa)),
  Math.round(testo[2] * alfa + fondo[2] * (1 - alfa)),
];

const INK: [number, number, number] = [26, 21, 51];
const CARTA: [number, number, number] = [250, 248, 245];

describe("399: la matematica del contrasto (validata prima di misurare)", () => {
  test("i casi noti: nero su bianco 21, il debito 2,86 si riproduce", () => {
    assert.equal(contrasto([0, 0, 0], [255, 255, 255]), 21);
    // #9A96AE su #FFFFFF: il debito del cricchetto (2,86) — se la matematica
    // lo vede, vede anche i suoi
    const r = contrasto([154, 150, 174], [255, 255, 255]);
    assert.ok(r > 2.7 && r < 3.0, `2,86 ± fascia: ${r.toFixed(2)}`);
  });

  test("l'inchiostro sulla carta passa il minimo con margine", () => {
    assert.ok(contrasto(INK, CARTA) >= 4.5, `${contrasto(INK, CARTA).toFixed(2)}`);
  });

  test("il testo a opacity .82 fuso sulla carta resta sopra 4,5", () => {
    const effettivo = fuso(INK, 0.82, CARTA);
    assert.ok(contrasto(effettivo, CARTA) >= 4.5, `${contrasto(effettivo, CARTA).toFixed(2)}`);
  });
});

describe("399: la pagina è pronta per la voce 132 (sorgente)", () => {
  const css = readFileSync(
    path.join(QUI, "..", "src", "app", "(marketing)", "onesta", "page.css"),
    "utf8",
  );

  test("i colori sono TOKEN dichiarati: --onesta-card e --onesta-bordo", () => {
    assert.ok(css.includes("--onesta-card:"), "il token della card è dichiarato");
    assert.ok(css.includes("--onesta-bordo:"), "il token del bordo è dichiarato");
  });

  test("non restano i token mai nati (--card/--bordo con fallback): quello era il difetto", () => {
    // il --card di globals è un tripletto hsl: invalido come background —
    // era la causa della card trasparente
    assert.ok(!css.includes("background: var(--card"), "il vecchio uso di --card è andato");
    assert.ok(!css.includes("var(--bordo,"), "--bordo non è mai esistito: era solo il fallback");
  });

  test("l'aggancio per la 132 è scritto: i valori di oggi sono identici alla resa", () => {
    // transparent era la resa reale del vecchio var(--card, …) invalido
    assert.match(css, /--onesta-card:\s*transparent/);
    assert.match(css, /--onesta-bordo:\s*rgba\(255, 255, 255, 0\.12\)/);
  });
});

describe("399: i testi nei dizionari della pagina (en + it, le altre ereditano)", () => {
  test("en e it sono completi: stesse sezioni e stessa struttura", () => {
    for (const lingua of ["en", "it"]) {
      const c = CONTENUTI[lingua];
      assert.ok(c, lingua);
      assert.ok(c.mai.length >= 3, `${lingua}: le promesse «mai» ci sono`);
      assert.ok(c.ancora.length >= 2, `${lingua}: le onestà «non ancora» ci sono`);
      assert.ok(c.notaPromessa.length > 10);
    }
  });

  test("il ripiego delle altre lingue è DICHIARATO, non inventato", () => {
    assert.deepEqual(Object.keys(CONTENUTI).sort(), ["en", "it"]);
  });
});
