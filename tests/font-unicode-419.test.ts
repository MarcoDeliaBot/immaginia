import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 121 — FONT UNICODE E STAMPA: LA COPERTURA DICHIARATA, PER LINGUA.
//
// Come funziona la resa (letta, non cambiata): l'export PDF RASTERIZZA la
// tela (canvas.toDataURL → addImage, editor-pdf-export.ts:107-115) — il PDF
// non incorpora nessun font, i glifi li cuoce il BROWSER al momento del
// disegno, scegliendo fra le 294 famiglie dichiarate in public/fonts/*/*.css
// tramite unicode-range. Quindi la domanda «questo carattere esce come
// quadratino?» si risponde così: **la famiglia dichiara il codepoint nel suo
// unicode-range o no?**
//
// Per ogni lingua del dizionario si prende la frase più lunga (valore vero,
// non inventato) e si verifica che ALMENO UNA famiglia dichiari ogni
// carattere. Chi non è coperto da nessuna famiglia dipende dai font di
// sistema del browser: su un sistema senza quello script, in stampa KDP
// escono i quadratini.
//
// Controllo positivo in fondo: un glifo egiziano (U+13000) che nessuna
// famiglia copre DEVE essere marcato mancante — la prova che il test sa
// fallire.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const RADICE = join(QUI, "..");
const DIR_FONTS = join(RADICE, "public", "fonts");
const DIR_I18N = join(RADICE, "src", "lib", "i18n");

// ── unicode-range: da «U+0600-06FF,U+1EE00-1EE03,U+30??» a intervalli ──────

type Intervallo = [number, number];

function* espandiToken(token: string): Generator<number> {
  const corpo = token.replace(/^u\+/i, "");
  if (!corpo.includes("?")) {
    yield parseInt(corpo, 16);
    return;
  }
  // «U+30??»: ogni «?» è una cifra esadecimale libera (0-F)
  let cifre: number[][] = [[]];
  for (const c of corpo) {
    if (c === "?") {
      const raddoppiata: number[][] = [];
      for (const prefisso of cifre) for (const n of [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]) raddoppiata.push([...prefisso, n]);
      cifre = raddoppiata;
    } else {
      for (const p of cifre) p.push(parseInt(c, 16));
    }
  }
  for (const p of cifre) yield parseInt(p.join(""), 16);
}

const intervalliDi = (rangeCss: string): Intervallo[] =>
  rangeCss
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .map((token) => {
      const corpo = token.replace(/^u\+/i, "");
      const parti = corpo.split("-");
      if (parti.length === 2) {
        return [...espandiToken(parti[0]), ...espandiToken(parti[1])] as [number, number];
      }
      const punto = [...espandiToken(corpo)][0];
      return [punto, punto] as [number, number];
    });

interface Famiglia {
  nome: string;
  intervalli: Intervallo[];
}

const copre = (famiglia: Famiglia, punto: number): boolean =>
  famiglia.intervalli.some(([a, b]) => punto >= a && punto <= b);

// ── il catalogo delle famiglie dai CSS di public/fonts ──────────────────────

const leggiFamiglie = (): Famiglia[] => {
  const famiglie: Famiglia[] = [];
  for (const dir of readdirSync(DIR_FONTS)) {
    const fileCss = readdirSync(join(DIR_FONTS, dir)).filter((f) => f.endsWith(".css"));
    const intervalli: Intervallo[] = [];
    for (const css of fileCss) {
      const testo = readFileSync(join(DIR_FONTS, dir, css), "utf8");
      for (const m of testo.matchAll(/unicode-range:\s*([^;]+);/g)) {
        for (const token of m[1].split(",")) {
          const corpo = token.trim();
          if (!/^u\+/i.test(corpo)) continue;
          if (corpo.includes("-")) {
            const [a, b] = corpo.replace(/^u\+/i, "").split("-");
            const ia = [...espandiToken(a)][0];
            const ib = [...espandiToken(b)][0];
            if (Number.isFinite(ia) && Number.isFinite(ib)) intervalli.push([ia, ib]);
          } else {
            const punto = [...espandiToken(corpo)][0];
            if (Number.isFinite(punto)) intervalli.push([punto, punto]);
          }
        }
      }
    }
    if (intervalli.length) famiglie.push({ nome: dir, intervalli });
  }
  return famiglie;
};

// ── i dizionari: una frase vera per lingua ──────────────────────────────────

const lingueDelDizionario = (): Array<{ lingua: string; frase: string }> => {
  const esclude = /(^en-|chiavi|index|extra|lingue)/;
  const lingue: Array<{ lingua: string; frase: string }> = [];
  for (const file of readdirSync(DIR_I18N)) {
    if (!file.endsWith(".ts") || esclude.test(file)) continue;
    const lingua = file.replace(".ts", "");
    const t = readFileSync(join(DIR_I18N, file), "utf8");
    // la frase VERA più lunga PREFERIBILMENTE non latina (per l'inglese basta
    // la più lunga): il rischio quadratino sta negli alfabeti, non nell'abc
    let frase = "";
    let fraseNonLatina = "";
    for (const m of t.matchAll(/"((?:[^"\\]|\\.)*)"/g)) {
      const valore = m[1].replace(/\\"/g, '"').replace(/\\\\/g, "\\");
      const nonLatina = /[^\u0000-\u024F\u2000-\u206F]/.test(valore);
      if (valore.length > frase.length) frase = valore;
      if (nonLatina && valore.length > fraseNonLatina.length) fraseNonLatina = valore;
    }
    lingue.push({ lingua, frase: fraseNonLatina || frase });
  }
  return lingue;
};

const FAMIGLIE = leggiFamiglie();
const LINGUE = lingueDelDizionario();

/** I caratteri della frase che NESSUNA famiglia dichiara. */
const mancantiDi = (frase: string): string[] => {
  const mancanti: string[] = [];
  for (const simbolo of frase) {
    const punto = simbolo.codePointAt(0)!;
    if (punto <= 0x20) continue; // spazi e controllo: il browser li gestisce
    const coperto = FAMIGLIE.some((f) => f.intervalli.some(([a, b]) => punto >= a && punto <= b));
    if (!coperto) mancanti.push(simbolo);
  }
  return mancanti;
};

describe("121: i font dell'export coprono le lingue del prodotto", () => {
  it("il catalogo dei font dichiara intervalli per 200+ famiglie", () => {
    assert.ok(FAMIGLIE.length >= 200, `famiglie con unicode-range: ${FAMIGLIE.length}`);
  });

  // Lo STATO MISURATO (16/9, main 2deb813c): 34 lingue coperte da almeno una
  // delle 294 famiglie; ja/ko/zh NON sono coperte — nessun font del catalogo
  // dichiara i range CJK, quindi quei testi si rendono coi font di sistema
  // del browser (aspetto diverso, e quadratini sui sistemi senza lo script).
  // ⚠️ Per la lettera NON si aggiungono font: se questo elenco cambia, la
  // prova arrossisce e la misura va rifatta.
  // LETTERA 451 (voce 121, Marco 21/9): con le tre famiglie Noto Sans
  // JP/KR/SC a fette del dizionario, ja/ko/zh passano da scoperte a coperte.
  const COPERTI_ATTESI = ['ar','be','bg','ca','cs','da','de','el','en','es','et','eu','fi','fr','ga','hr','hu','is','it','ja','ko','lt','lv','mt','nl','no','pl','pt','ro','ru','sk','sl','sq','sv','uk','zh'];
  const SCOPERTI_ATTESI: string[] = [];

  it('le lingue coperte sono esattamente quelle misurate il 16/9', () => {
    const coperte = LINGUE.filter(({ frase }) => mancantiDi(frase).length === 0).map(({ lingua }) => lingua).sort();
    const scoperte = LINGUE.filter(({ frase }) => mancantiDi(frase).length > 0).map(({ lingua }) => lingua).sort();
    assert.deepEqual(coperte.sort(), [...COPERTI_ATTESI].sort(), 'le lingue coperte sono cambiate: rifai la misura');
    assert.deepEqual(scoperte.sort(), [...SCOPERTI_ATTESI].sort(), 'le lingue scoperte sono cambiate: rifai la misura');
  });

  it("controllo positivo: un glifo egiziano (U+13000) viene marcato mancante", () => {
    const mancanti = mancantiDi("𓀀");
    assert.deepEqual(mancanti, ["𓀀"], "il glifo non coperto DEVE essere segnalato");
  });

  it("controllo di sanità: una lettera latina è coperta", () => {
    assert.deepEqual(mancantiDi("ciao"), [], "la «a» latina deve essere coperta");
  });
});
