import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 132 — LA CORNICE DELL'EDITOR DI NOTTE (tranche 1).
//
// La landing misurava 54 coppie su 54; qui si misura la CORNICE dell'editor —
// barre, pannelli, schede e menu — con lo stesso metro (≥ 4,5 per coppia).
//
// ⚠️ LA TELA NON È IN QUESTA PROVA E NON DEVE ESSERCI MAI: il foglio
// dell'utente mantiene il colore che LUI ha scelto. È una scelta dichiarata
// in ricevuta, non una dimenticanza: il contrasto va misurato fra il testo
// dell'INTERFACCIA e la sua superficie, mai fra l'interfaccia e il disegno.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const RADICE = join(QUI, "..");
const globals = readFileSync(join(RADICE, "src/app/globals.css"), "utf8");

const blocco = (css: string, selettore: string): Record<string, string> => {
  const mappa: Record<string, string> = {};
  const i = css.indexOf(selettore);
  if (i < 0) return mappa;
  const taglio = css.slice(i);
  const corpo = taglio.slice(taglio.indexOf("{") + 1, taglio.indexOf("}"));
  for (const riga of corpo.split("\n")) {
    const m = riga.match(/(--[\w-]+)\s*:\s*([^;]+);/);
    if (m) mappa[m[1]] = m[2].trim();
  }
  return mappa;
};

const radice = blocco(globals, ":root");
// ⚠️ `.dark` compare anche nei commenti del foglio: serve il blocco VERO,
// quello con la graffa accanto (`.dark {`).
const notteGlobals = blocco(globals, ".dark {");
const notte = (token: string): string => notteGlobals[token] ?? radice[token] ?? "";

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
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const f = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contrasto = (a: string, b: string): number => {
  const [x, y] = [L(risolvi(a)), L(risolvi(b))].sort((p, q) => q - p);
  return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100;
};

const leggi = (rel: string): string => readFileSync(join(RADICE, rel), "utf8");

describe("132: la cornice dell'editor di notte, misurata", () => {
  it("le coppie notturne delle superfici toccate sono tutte ≥ 4,5", () => {
    // Le schede che prima restavano bianche di notte (IconMotionPicker,
    // costruttore grafici, schede di testo) di notte diventano bg-card:
    // i testi dentro usano i token, quindi le coppie sono queste.
    const coppie: [string, string, string][] = [
      ["--card-foreground", "--card", "il titolo della scheda sulla scheda"],
      ["--foreground", "--card", "il testo del corpo sulla scheda"],
      ["--muted-foreground", "--card", "il testo secondario sulla scheda"],
      ["--card-foreground", "--muted", "il testo sulla superficie attenuata"],
      ["--muted-foreground", "--muted", "il secondario sulla superficie attenuata"],
      ["--popover-foreground", "--popover", "il testo dei menu contestuali"],
      ["--primary-foreground", "--primary", "il bianco sui pulsanti primari"],
      ["#d8b4fe", "--card", "l'icona viola del badge del selettore d'icone"],
    ];
    for (const [inchiostro, fondo, chi] of coppie) {
      // i token passano per il blocco notte; i letterali (#hex) valgono sé stessi
      const inchiostroRisolto = inchiostro.startsWith("--") ? notte(inchiostro) : inchiostro;
      const fondoRisolto = fondo.startsWith("--") ? notte(fondo) : fondo;
      const c = contrasto(inchiostroRisolto, fondoRisolto);
      assert.ok(
        c >= 4.5,
        `di notte «${chi}» (${inchiostro}=${inchiostroRisolto} su ${fondo}=${fondoRisolto}) scende a ${c}`,
      );
    }
  });

  it("le superfici che erano bianche di notte ora portano le varianti dark", () => {
    const shape = leggi("src/features/editor/components/shape-sidebar.tsx");
    const text = leggi("src/features/editor/components/text-sidebar.tsx");
    // il selettore di movimento delle icone e il costruttore di grafici
    assert.match(shape, /dark:border-border dark:from-card dark:via-card dark:to-card/);
    assert.match(shape, /dark:border-border dark:from-card dark:to-card/);
    assert.match(shape, /dark:bg-violet-500\/15 dark:text-violet-300/);
    // le tre schede di testo e i tre divisori
    const quante = (text.match(/dark:from-card dark:to-card/g) ?? []).length;
    assert.equal(quante, 3, "le tre schede di testo seguono il tema");
    const divisori = (text.match(/border-slate-100 px-4 py-5 dark:border-border/g) ?? []).length;
    assert.equal(divisori, 3, "i divisori di sezione seguono il tema");
  });

  it("la TELA resta fuori: nessuna variante notte sul colore del foglio", () => {
    // Il colore del foglio è contenuto dell'utente: il buio non lo tocca.
    // La guardia: i punti bg-white legittimi (miniature e pallini del tema)
    // restano SENZA dark: — se qualcuno li scurisce, sta cancellando il
    // bianco della pagina che l'utente vede.
    const navbar = leggi("src/features/editor/components/navbar.tsx");
    const bg = leggi("src/features/editor/components/background-sidebar.tsx");
    assert.match(navbar, /rounded-full bg-white shadow/);
    assert.match(bg, /rounded-lg border bg-white object-cover/);
  });
});
