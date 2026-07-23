// ─────────────────────────────────────────────────────────────────────────────
// CONTROLLO ORTOGRAFICO (18/7, priorità di Marco: «Dovrebbe segnalare
// l'errore ortografico» — es. "ocn" → "con").
// - Bilingue IT/EN, self-hostato in /public/dict (zero CDN, pattern OCR):
//   · italiano: elenco di 123.620 parole (MIT, an-array-of-italian-words)
//     in un Set + suggerimenti a distanza-di-modifica 1 fatti in casa;
//   · inglese: Hunspell vero via nspell (MIT) con en.aff/en.dic (MIT+BSD).
//   Il dizionario italiano GPL è stato SCARTATO (regola vincolante #2).
// - Le parole sbagliate hanno la sottolineatura ONDULATA ROSSA disegnata in
//   after:render sopra i bounding box dei caratteri (stile Canva/Word), e
//   il menu del tasto destro propone le correzioni ("ocn → con").
// - Tutto LAZY: motore e dizionari si caricano al primo testo sul foglio,
//   in un chunk separato — l'editor non si appesantisce.
// ─────────────────────────────────────────────────────────────────────────────

export interface Misspell {
  /** offset in unità di codice UTF-16 dentro obj.text */
  start: number;
  end: number;
  word: string;
}

export interface SpellFix {
  word: string;
  suggestion: string;
  start: number;
  end: number;
}

interface Spellers {
  check: (w: string) => boolean;
  suggest: (w: string) => string[];
}

let spellersP: Promise<Spellers> | null = null;
/** riempito appena il motore è pronto: il menu destro legge in sincrono */
export let spellersReady: Spellers | null = null;

const IT_ALPHABET = "abcdefghijklmnopqrstuvwxyzàèéìòù'";

// Il dizionario italiano (an-array-of-italian-words) è memorizzato SENZA accenti
// ("citta", "perche", "caffe"): senza questo confronto, ogni parola italiana
// scritta CORRETTAMENTE con l'accento ("qualità", "città", "perché") verrebbe
// segnalata come errore (bug segnalato da Marco 22/7). Toglie anche eventuali
// accenti "decomposti" (a + U+0300) che il regex spezzerebbe.
const stripDiacritics = (w: string) =>
  w.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// Abilita/disabilita il controllo ortografico (persistito). Marco 22/7.
let spellEnabled = (() => {
  try {
    return localStorage.getItem("immaginia.spellcheck") !== "0";
  } catch {
    return true;
  }
})();
export const isSpellEnabled = () => spellEnabled;

// Parole aggiunte dall'utente ("Aggiungi al dizionario", Marco 22/7), persistite.
// Salvate nella forma "nuda" (senza accenti, minuscola) per coerenza col dizionario.
const CUSTOM_KEY = "immaginia.dict.custom";
const bareForm = (w: string) => stripDiacritics(w.toLowerCase());
const loadCustom = (): Set<string> => {
  try {
    const arr = JSON.parse(localStorage.getItem(CUSTOM_KEY) || "[]");
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
};
let customWords = loadCustom();
export const getCustomWords = () => [...customWords];

/** Suggerimenti "alla Norvig": tutte le varianti a distanza 1 presenti nel Set. */
function edits1InSet(word: string, set: { has(w: string): boolean }, max = 5): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const push = (w: string) => {
    if (w && w !== word && !seen.has(w) && set.has(w)) {
      seen.add(w);
      out.push(w);
    }
  };
  const n = word.length;
  // cancellazioni
  for (let i = 0; i < n && out.length < max; i++) push(word.slice(0, i) + word.slice(i + 1));
  // scambi di lettere adiacenti (il refuso più comune: "ocn" → "con")
  for (let i = 0; i < n - 1 && out.length < max; i++)
    push(word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2));
  // sostituzioni
  for (let i = 0; i < n && out.length < max; i++)
    for (const c of IT_ALPHABET) {
      push(word.slice(0, i) + c + word.slice(i + 1));
      if (out.length >= max) break;
    }
  // inserzioni
  for (let i = 0; i <= n && out.length < max; i++)
    for (const c of IT_ALPHABET) {
      push(word.slice(0, i) + c + word.slice(i));
      if (out.length >= max) break;
    }
  return out;
}

export async function getSpellers(): Promise<Spellers> {
  spellersP ??= (async () => {
    const load = (u: string) =>
      fetch(u).then((r) => {
        if (!r.ok) throw new Error("dizionario mancante: " + u);
        return r.text();
      });
    const [itTxt, enAff, enDic, nspellMod] = await Promise.all([
      load("/dict/it.txt"),
      load("/dict/en.aff"),
      load("/dict/en.dic"),
      import("nspell"),
    ]);
    // Map parola → posizione nella lista: la lista è ORDINATA PER FREQUENZA
    // (di, e, che, a, la…), quindi l'indice è un punteggio di frequenza
    // gratis — decisivo per scegliere il suggerimento giusto.
    const itMap = new Map<string, number>();
    itTxt.split(/\r?\n/).forEach((raw, i) => {
      const w = bareForm(raw.trim());
      if (w && !itMap.has(w)) itMap.set(w, i);
    });
    const nspell = (nspellMod as any).default;
    const en = nspell(enAff, enDic);
    const sp: Spellers = {
      check: (w: string) => {
        const lw = w.toLowerCase();
        // il dizionario IT è senza accenti → confronto anche sulla forma "nuda"
        // (così "qualità", "città", "perché" NON risultano errori)
        const bare = stripDiacritics(lw);
        return (
          customWords.has(bare) ||
          itMap.has(w) ||
          itMap.has(lw) ||
          itMap.has(bare) ||
          en.correct(w) ||
          en.correct(lw)
        );
      },
      suggest: (w: string) => {
        const lw = w.toLowerCase();
        const it = edits1InSet(bareForm(lw), itMap as any, 12);
        const enS = (en.suggest(w) as string[]).slice(0, 4);
        const merged = [...it, ...enS].filter((s, i, a) => a.indexOf(s) === i);
        // Punteggio (più basso = meglio): un refuso raramente sbaglia la
        // PRIMA lettera; a parità, vince la parola più FREQUENTE
        // ("Qusto"→"Questo" batte "Quito"; "helo"→"hello" batte "elo");
        // la lunghezza vicina fa da spareggio.
        const rank = (s: string) => {
          const r = itMap.get(bareForm(s));
          return r === undefined ? 60_000 : r; // solo-inglese: rango medio
        };
        const score = (s: string) =>
          (s[0]?.toLowerCase() === lw[0] ? 0 : 150_000) +
          rank(s) +
          Math.abs(s.length - lw.length) * 300;
        merged.sort((a, b) => score(a) - score(b));
        // rispetta la maiuscola iniziale della parola scritta
        const isCap = w[0] === w[0].toUpperCase() && w[0] !== w[0].toLowerCase();
        return merged
          .slice(0, 4)
          .map((s) => (isCap ? s[0].toUpperCase() + s.slice(1) : s));
      },
    };
    spellersReady = sp;
    return sp;
  })().catch((e) => {
    spellersP = null; // riprovabile
    throw e;
  });
  return spellersP;
}

const isTextObj = (o: any) =>
  o &&
  (o.type === "textbox" || o.type === "i-text" || o.type === "text") &&
  typeof o.text === "string" &&
  !o.excludeFromExport &&
  o.name !== "clip";

/** unità di codice → indice grapheme (fabric ragiona in grapheme) */
const cuToGrapheme = (text: string, cu: number) => Array.from(text.slice(0, cu)).length;

function scanObject(o: any, sp: Spellers) {
  if (!isTextObj(o)) return;
  if (!spellEnabled) {
    o.__misspells = undefined;
    return;
  }
  const text: string = String(o.text);
  const miss: Misspell[] = [];
  const re = /[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF']{2,}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const w = m[0].replace(/^'+|'+$/g, "");
    if (w.length < 2) continue;
    if (/\d/.test(w)) continue;
    if (w === w.toUpperCase() && w.length <= 6) continue; // sigle (PDF, AI…)
    if (sp.check(w)) continue;
    miss.push({ start: m.index, end: m.index + m[0].length, word: w });
    if (miss.length >= 60) break; // paranoia su testi enormi
  }
  o.__misspells = miss.length ? miss : undefined;
}

// `sc` = scala schermo del contesto (zoom × scala oggetto): l'onda deve
// avere spessore/ampiezza COSTANTI in pixel di SCHERMO, altrimenti allo
// zoom tipico 0.4 il tratto da 1.3px diventa mezzo pixel → invisibile
// (bug trovato col probe pixel del 18/7).
function drawSquiggle(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  y: number,
  sc: number,
) {
  const A = 1.7 / sc; // ampiezza
  const L = 4 / sc; // semi-lunghezza d'onda
  ctx.lineWidth = 1.5 / sc;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  let x = x1;
  let up = true;
  while (x < x2) {
    const nx = Math.min(x + L, x2);
    ctx.quadraticCurveTo((x + nx) / 2, y + (up ? -A : A) * 2, nx, y);
    up = !up;
    x = nx;
  }
  ctx.stroke();
}

/** Attiva/disattiva il controllo ortografico e ridisegna (Marco 22/7). */
export function setSpellEnabled(canvas: any, on: boolean) {
  spellEnabled = on;
  try {
    localStorage.setItem("immaginia.spellcheck", on ? "1" : "0");
  } catch {}
  const objs = canvas?.getObjects?.() ?? [];
  if (on && spellersReady) {
    objs.forEach((o: any) => scanObject(o, spellersReady!));
  } else {
    objs.forEach((o: any) => {
      o.__misspells = undefined;
    });
  }
  canvas?.requestRenderAll?.();
}

/** Aggiunge una parola al dizionario personale e ri-scansiona (Marco 22/7). */
export function addCustomWord(canvas: any, word: string) {
  const bare = bareForm(word);
  if (!bare) return;
  customWords.add(bare);
  try {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify([...customWords]));
  } catch {}
  const objs = canvas?.getObjects?.() ?? [];
  if (spellersReady) objs.forEach((o: any) => scanObject(o, spellersReady!));
  canvas?.requestRenderAll?.();
}

/** Parole segnalate come errate nell'oggetto (per "Aggiungi al dizionario"). */
export function getMisspelledWords(o: any, max = 5): string[] {
  const miss: Misspell[] = o?.__misspells;
  if (!spellEnabled || !miss?.length) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of miss) {
    const k = m.word.toLowerCase();
    if (!seen.has(k)) {
      seen.add(k);
      out.push(m.word);
    }
    if (out.length >= max) break;
  }
  return out;
}

/** Correzioni disponibili per l'oggetto (per il menu del tasto destro). */
export function getSpellFixes(o: any, max = 3): SpellFix[] {
  const sp = spellersReady;
  const miss: Misspell[] = o?.__misspells;
  if (!spellEnabled || !sp || !miss?.length) return [];
  const out: SpellFix[] = [];
  for (const ms of miss) {
    const sugg = sp.suggest(ms.word)[0];
    if (sugg) out.push({ word: ms.word, suggestion: sugg, start: ms.start, end: ms.end });
    if (out.length >= max) break;
  }
  return out;
}

/** Applica una correzione e riesegue la scansione (il salvataggio parte da object:modified). */
export function applySpellFix(canvas: any, o: any, fix: SpellFix) {
  if (!isTextObj(o)) return;
  const text: string = String(o.text);
  const next = text.slice(0, fix.start) + fix.suggestion + text.slice(fix.end);
  o.set("text", next);
  if (spellersReady) scanObject(o, spellersReady);
  o.setCoords();
  canvas.fire("object:modified", { target: o });
  canvas.requestRenderAll();
}

/**
 * Aggancia il controllo ortografico al canvas (idempotente): scansione al
 * primo giro + a ogni modifica di testo, disegno delle onde in after:render.
 */
export async function attachSpellcheck(canvas: any) {
  if (!canvas || canvas.__spellAttached) return;
  canvas.__spellAttached = true;

  let sp: Spellers;
  try {
    sp = await getSpellers();
  } catch {
    canvas.__spellAttached = false; // riprova al prossimo mount
    return;
  }

  let timer: any = null;
  const rescanAll = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      canvas.getObjects?.().forEach((o: any) => scanObject(o, sp));
      canvas.requestRenderAll();
    }, 350);
  };
  canvas.__spellRescan = rescanAll;

  canvas.getObjects?.().forEach((o: any) => scanObject(o, sp));
  canvas.requestRenderAll();

  canvas.on("text:changed", rescanAll);
  canvas.on("object:added", rescanAll);
  canvas.on("object:modified", rescanAll);

  canvas.on("after:render", () => {
    const ctx: CanvasRenderingContext2D = canvas.contextContainer;
    if (!ctx) return;
    const vt = canvas.viewportTransform;
    for (const o of canvas.getObjects?.() ?? []) {
      const miss: Misspell[] = o.__misspells;
      if (!miss?.length || !isTextObj(o) || o.visible === false) continue;
      const cb = o.__charBounds;
      if (!cb) continue;
      ctx.save();
      if (vt) ctx.transform(vt[0], vt[1], vt[2], vt[3], vt[4], vt[5]);
      const mtx = o.calcTransformMatrix();
      ctx.transform(mtx[0], mtx[1], mtx[2], mtx[3], mtx[4], mtx[5]);
      ctx.strokeStyle = "#ef4444";
      // scala schermo complessiva = zoom viewport × scala dell'oggetto
      const sc =
        ((vt ? vt[0] : 1) * Math.hypot(mtx[0], mtx[1])) || 1;
      const halfW = o.width / 2;
      const halfH = o.height / 2;
      // quota di ogni riga visiva (il Textbox va a capo da solo)
      const tops: number[] = [];
      let acc = 0;
      const nLines = o._textLines?.length ?? 0;
      for (let i = 0; i < nLines; i++) {
        tops.push(acc);
        acc += o.getHeightOfLine(i);
      }
      const text: string = String(o.text);
      for (const ms of miss) {
        try {
          const g1 = cuToGrapheme(text, ms.start);
          const g2 = Math.max(g1, cuToGrapheme(text, ms.end) - 1);
          const c1 = o.get2DCursorLocation(g1);
          const c2 = o.get2DCursorLocation(g2);
          const li = c1.lineIndex;
          const row = cb[li];
          if (!row) continue;
          const b1 = row[c1.charIndex];
          // se la parola va a capo, sottolinea solo il pezzo sulla prima riga
          const endIdx =
            c2.lineIndex === li ? Math.min(c2.charIndex, row.length - 1) : row.length - 1;
          const b2 = row[endIdx];
          if (!b1 || !b2) continue;
          const lineLeft = o._getLineLeftOffset?.(li) ?? 0;
          const x1 = -halfW + lineLeft + b1.left;
          const x2 = -halfW + lineLeft + b2.left + b2.width;
          const y = -halfH + tops[li] + o.getHeightOfLine(li) / (o.lineHeight || 1.16) + 1.5;
          if (x2 > x1) drawSquiggle(ctx, x1, x2, y, sc);
        } catch {
          /* una parola che non si riesce a mappare non deve rompere il render */
        }
      }
      ctx.restore();
    }
  });
}
