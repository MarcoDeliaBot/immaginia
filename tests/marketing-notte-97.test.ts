// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 97 — IL CONTRASTO NOTTURNO DEL MARKETING (voce 199).
//
// STORIA: nato come gate della «strada b» (il marketing resta chiaro di
// notte) e riscritto il 13/9 dalla LETTERA 377 (voce 132-A): la notte del
// marketing è VERA, il blocco `html.dark` del foglio è la palette notturna,
// e questa prova ne verifica le coppie.
//
// La prova legge i DUE fogli (il marketing e globals) e risolve i valori
// EFFETTIVI di notte: un token del marketing vale quello dichiarato nel
// blocco `html.dark` del foglio se c'è, altrimenti cade nel blocco `.dark`
// di globals — ed è proprio la caduta che era il difetto (2,42 < 4,5).
// Per ogni coppia inchiostro/fondo del marketing il contrasto di notte non
// scende sotto 4,5, coi due controlli positivi dentro (bianco/nero 21,00,
// #767676/bianco 4,54). Controprova: tolto un token dal blocco `html.dark`,
// la prova arrossisce nominandolo.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { it } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const foglio = readFileSync(
  join(process.cwd(), "src", "app", "(marketing)", "immaginia-landing.css"),
  "utf8",
);
const globals = readFileSync(
  join(process.cwd(), "src", "app", "globals.css"),
  "utf8",
);

const blocco = (css: string, selettore: string) => {
  const i = css.indexOf(selettore + " {");
  if (i < 0) return {};
  const fine = css.indexOf("}", i);
  const corpo = css.slice(i, fine);
  const mappa: Record<string, string> = {};
  for (const m of corpo.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    mappa[`--${m[1]}`] = m[2].trim();
  }
  return mappa;
};

const radice = blocco(foglio, ":root");
const notteFoglio = blocco(foglio, "html.dark");
const notteGlobals = blocco(globals, ".dark");

// il valore EFFETTIVO di notte: vince la ri-dichiarazione del foglio
const notte = (token: string): string => notteFoglio[token] ?? notteGlobals[token] ?? radice[token];

const daHslAiPixel: Record<string, string> = {};
// i valori HSL di globals (es. "217.2 32.6% 17.5%") vanno in RGB per la formula
const hslToRgb = (hsl: string): string => {
  const [h, sPct, lPct] = hsl.split(/[\s%]+/).filter(Boolean).map(Number);
  const a = (sPct / 100) * Math.min(lPct / 100, 1 - lPct / 100);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = lPct / 100 - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)));
    return Math.round(255 * c).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
};
const risolvi = (valore: string): string => {
  const v = valore.trim();
  if (v.startsWith("#")) return v;
  if (/^\d/.test(v)) return hslToRgb(v);
  if (v.startsWith("var(")) return notte(v.slice(4, -1).trim());
  return v;
};

const L = (hex: string): number => {
  const c = hex.replace("#", "");
  const full =
    c.length === 3
      ? c
          .split("")
          .map((x) => x + x)
          .join("")
      : c;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  const f = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contrasto = (a: string, b: string): number => {
  const [x, y] = [L(risolvi(a)), L(risolvi(b))].sort((p, q) => q - p);
  return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100;
};

it("controlli positivi: bianco su nero 21,00 e #767676 su bianco 4,54", () => {
  assert.equal(contrasto("#FFFFFF", "#000000"), 21);
  assert.equal(contrasto("#767676", "#FFFFFF"), 4.54);
});

it("di notte ogni testo del marketing resta sopra 4,5 sulla sua superficie", () => {
  // ⚠️ ROLI NOTTURNI (lettera 377): di notte --ink È una superficie (il
  // footer, il plan.pro, il close-cta lo usano da fondo) e non c'è più testo
  // che lo usi come colore — le coppie qui sotto sono i ruoli di lettura veri.
  const coppie: [string, string, string][] = [
    ["--fg", "--bg", "il testo del corpo"],
    ["--muted", "--bg", "il testo secondario"],
    ["--faint", "--bg", "il grigio debole sul fondo"],
    ["--muted", "--surface", "il secondario sulla superficie"],
    ["--muted", "--surface-2", "il secondario sui pannelli tenui"],
    ["--faint", "--surface", "il grigio debole sulla superficie"],
    ["--magia-testo", "--bg", "il viola che si legge sul fondo"],
    ["--magia-testo", "--surface", "il viola che si legge sulla superficie"],
    ["--scintilla-testo", "--surface", "l'ambra leggibile sulla superficie"],
    ["--verde-testo", "--surface", "il verde degli esiti sulla superficie"],
  ];
  for (const [inchiostro, fondo, chi] of coppie) {
    const c = contrasto(notte(inchiostro), notte(fondo));
    assert.ok(
      c >= 4.5,
      `di notte ${chi} (${inchiostro}=${notte(inchiostro)} su ${fondo}=${notte(fondo)}) scende a ${c}`,
    );
  }
});

it("i token del marketing non cadono nel .dark di globals: la notte è dichiarata nel foglio", () => {
  const segreti = ["--muted", "--border", "--border-2", "--scintilla", "--fucsia", "--fg", "--bg", "--surface"];
  const mancano = segreti.filter((t) => notteFoglio[t] === undefined);
  assert.deepEqual(
    mancano,
    [],
    `token senza valore notturno nel foglio (cadono nel .dark di globals): ${mancano.join(", ")}`,
  );
});

it("la notte è VERA: i token di lettura cambiano valore dal giorno (lettera 377)", () => {
  // Controprova della strada b rovesciata: se qualcuno ri-porta la palette
  // notturna a quella diurna, qui arrossisce nominando il token.
  const cheCambiano = ["--carta", "--surface", "--fg", "--muted", "--faint", "--border"];
  for (const t of cheCambiano) {
    assert.notEqual(
      risolvi(notteFoglio[t]),
      risolvi(radice[t]),
      `${t} di notte vale ancora il valore del giorno: la notte non è vera`,
    );
  }
});
