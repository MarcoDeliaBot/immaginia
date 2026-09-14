// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 107 — IL CANCELLO DI GIORNO per il foglio del marketing.
//
// La prova del 97 (marketing-notte-97.test.ts) verifica le coppie DI NOTTE:
// nessuno verificava il giorno, e --faint (#9A96AE su carta) valeva 2,70
// anche a sole alto. Qui si risolvono i token DI GIORNO (blocco :root) e
// ogni inchiostro usato dal foglio deve fare ≥ 4,5 sulla sua superficie.
//
// ── LA FORMULA È QUELLA DEL 97 ── (copiata con questo commento, non
// riscritta: due formule darebbero due numeri — vedi ricevuta del 97 e i
// controlli positivi che la legano: bianco/nero 21,00, #767676/bianco 4,54).
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { it } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const foglio = readFileSync(
  join(process.cwd(), "src", "app", "(marketing)", "immaginia-landing.css"),
  "utf8",
);

const blocco = (css: string, selettore: string): Record<string, string> => {
  const i = css.indexOf(selettore + " {");
  if (i < 0) return {};
  const fine = css.indexOf("}", i);
  const mappa: Record<string, string> = {};
  for (const m of css.slice(i, fine).matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    mappa[`--${m[1]}`] = m[2].trim();
  }
  return mappa;
};

const giorno = blocco(foglio, ":root");
const notteFoglio = blocco(foglio, "html.dark");

const L = (hex: string): number => {
  const c = hex.replace("#", "");
  const full =
    c.length === 3
      ? c.split("").map((x) => x + x).join("")
      : c;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  const f = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contrasto = (a: string, b: string): number => {
  const [x, y] = [L(a), L(b)].sort((p, q) => q - p);
  return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100;
};

it("controlli positivi: bianco su nero 21,00 · #767676 su bianco 4,54", () => {
  assert.equal(contrasto("#FFFFFF", "#000000"), 21);
  assert.equal(contrasto("#767676", "#FFFFFF"), 4.54);
});

it("di GIORNO ogni testo del marketing fa ≥ 4,5 sulla sua superficie", () => {
  const coppie: [string, string, string][] = [
    ["--ink", "--carta", "l'inchiostro sulla carta"],
    ["--muted", "--carta", "il secondario sulla carta"],
    ["--faint", "--carta", "il grigio debole sulla carta"],
    ["--ink", "--surface", "l'inchiostro sulla superficie"],
    ["--muted", "--surface", "il secondario sulla superficie"],
    ["--faint", "--surface", "il grigio debole sulla superficie"],
  ];
  for (const [inchiostro, fondo, chi] of coppie) {
    const c = contrasto(giorno[inchiostro], giorno[fondo]);
    assert.ok(
      c >= 4.5,
      `di giorno ${chi} (${inchiostro}=${giorno[inchiostro]} su ${fondo}=${giorno[fondo]}) fa ${c}`,
    );
  }
});

it("--faint ha un gemello notturno, e regge ≥ 4,5 (lettera 377, voce 132-A)", () => {
  // STORIA: dal 107 al 12/9 il gemello era vietato (strada b: il valore vivo
  // era quello del giorno, e la notte era la stessa pagina). Dalla lettera
  // 377 la notte è una palette vera: senza gemello, il grigio diurno sul
  // fondo notturno scenderebbe a ~3,7.
  assert.notEqual(
    notteFoglio["--faint"],
    undefined,
    "html.dark non dichiara --faint: di notte il grigio diurno cade sotto 4,5",
  );
  const c = contrasto(notteFoglio["--faint"], notteFoglio["--carta"]);
  assert.ok(
    c >= 4.5,
    `il gemello notturno di --faint (${notteFoglio["--faint"]}) su --carta (${notteFoglio["--carta"]}) fa ${c}`,
  );
});
