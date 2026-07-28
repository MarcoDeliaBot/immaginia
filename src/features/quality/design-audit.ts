// ─────────────────────────────────────────────────────────────────────────────
// IL MOTORE DEL CONTROLLO QUALITÀ (28/7, blocco 1b).
//
// Fino a oggi il widget della Dashboard leggeva i **metadati** dei progetti —
// nome, misure, anteprima — e per tre voci su cinque diceva onestamente «Non
// verificato». Questo modulo apre il disegno e guarda dentro.
//
// ── LA REGOLA CHE LO GOVERNA ──
// **Ogni verdetto deve essere spiegabile in una frase e riproducibile.** Niente
// modelli, niente punteggi estetici: «bello» non è misurabile e chi lo pretende
// mente. Qui si misurano cose che hanno una soglia oggettiva e un rimedio
// evidente — un testo troppo piccolo per essere letto, un contrasto sotto la
// norma, un'immagine ingrandita oltre i suoi pixel, un elemento che esce dal
// foglio. Se un controllo non si può calcolare, **non compare**: e a monte
// resterà «Non verificato», che è la stessa scelta di sempre.
//
// ── PERCHÉ GIRA DOVE C'È IL CANVAS ──
// Il disegno pesa; il verdetto pesa cinquanta byte. Calcolarlo sul server
// vorrebbe dire caricare il JSON di ogni progetto a ogni apertura della
// Dashboard — cioè il modo esatto in cui il 26/7 la quota Neon è finita. Si
// calcola nell'editor, dove il canvas è già in memoria, e si salva il verdetto.
// ─────────────────────────────────────────────────────────────────────────────

export type EsitoControllo = "ok" | "warn";

export type IdControllo =
  | "testo"
  | "colori"
  | "brand"
  | "margini"
  | "risoluzione";

export interface ControlloDisegno {
  id: IdControllo;
  esito: EsitoControllo;
  /** Quante cose non vanno: serve a dire «3 testi troppo piccoli», non «warn». */
  quante?: number;
}

export interface AuditDisegno {
  /** Versione del formato: un verdetto vecchio non va letto con regole nuove. */
  v: 1;
  controlli: ControlloDisegno[];
}

const NOMI_TECNICI = new Set(["clip", "guide", "group", "table", "chart", "vignette"]);
const TIPI_TESTO = new Set(["textbox", "i-text", "text"]);

/** Il JSON può arrivare come stringa, oggetto, o spazzatura. Non si lancia mai. */
const analizza = (json: unknown): Record<string, unknown> | null => {
  if (!json) return null;
  if (typeof json === "object") return json as Record<string, unknown>;
  if (typeof json !== "string") return null;
  try {
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
};

/** Gli oggetti della prima pagina, sia nel formato singolo sia nel deck v2. */
const oggettiPrimaPagina = (parsed: Record<string, unknown> | null): Record<string, unknown>[] => {
  if (!parsed) return [];
  const pagine = parsed.pages as unknown;
  if (Array.isArray(pagine) && pagine.length) {
    const prima = (pagine[0] as Record<string, unknown>)?.json;
    const p = typeof prima === "string" ? analizza(prima) : (prima as Record<string, unknown>);
    return Array.isArray(p?.objects) ? (p!.objects as Record<string, unknown>[]) : [];
  }
  return Array.isArray(parsed.objects) ? (parsed.objects as Record<string, unknown>[]) : [];
};

const numero = (v: unknown, predefinito = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : predefinito;
};

/** `#rgb`, `#rrggbb`, `rgb(...)` → canali. `null` se non è un colore pieno. */
export const canaliDi = (colore: unknown): [number, number, number] | null => {
  const testo = String(colore ?? "").trim().toLowerCase();
  if (!testo || testo === "transparent") return null;
  const rgb = testo.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/);
  if (rgb) {
    const c = [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])] as [number, number, number];
    return c.every((n) => n <= 255) ? c : null;
  }
  const esa = testo.replace(/^#/, "");
  if (/^[0-9a-f]{3}$/.test(esa)) {
    return [
      parseInt(esa[0] + esa[0], 16),
      parseInt(esa[1] + esa[1], 16),
      parseInt(esa[2] + esa[2], 16),
    ];
  }
  if (/^[0-9a-f]{6}$/.test(esa)) {
    return [
      parseInt(esa.slice(0, 2), 16),
      parseInt(esa.slice(2, 4), 16),
      parseInt(esa.slice(4, 6), 16),
    ];
  }
  return null;
};

const luminanza = (canali: [number, number, number]) => {
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(canali[0]) + 0.7152 * lin(canali[1]) + 0.0722 * lin(canali[2]);
};

/**
 * Il rapporto di contrasto WCAG fra due colori, 1..21. `null` quando uno dei
 * due non è un colore pieno — un testo sopra una foto non si giudica da qui,
 * e inventare un numero sarebbe peggio che non darlo.
 */
export const contrasto = (primo: unknown, secondo: unknown): number | null => {
  const a = canaliDi(primo);
  const b = canaliDi(secondo);
  if (!a || !b) return null;
  const la = luminanza(a);
  const lb = luminanza(b);
  return (
    Math.round(((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)) * 100) / 100
  );
};

/**
 * Il corpo del testo come si vede DAVVERO: `fontSize` moltiplicato per la scala
 * dell'oggetto. Un 12pt ingrandito tre volte si legge benissimo, e un 40pt
 * rimpicciolito a un quarto no: giudicare `fontSize` da solo sbaglierebbe
 * entrambi.
 */
export const corpoEffettivo = (oggetto: Record<string, unknown>): number =>
  numero(oggetto.fontSize) * (numero(oggetto.scaleY, 1) || 1);

export interface OpzioniAudit {
  larghezza: number;
  altezza: number;
  /** I colori del Brand Kit. Vuoto = il controllo «brand» non si può fare. */
  coloriBrand?: string[];
}

/**
 * Il verdetto su un disegno. Non lancia mai: JSON vuoto o rotto → nessun
 * controllo, cioè «non lo so», che è diverso da «va tutto bene».
 */
export const auditDisegno = (json: unknown, opzioni: OpzioniAudit): AuditDisegno => {
  const parsed = analizza(json);
  const tutti = oggettiPrimaPagina(parsed);
  const oggetti = tutti.filter((o) => !NOMI_TECNICI.has(String(o?.name ?? "")));
  if (!oggetti.length) return { v: 1, controlli: [] };

  const larghezza = Math.max(1, numero(opzioni.larghezza, 1));
  const altezza = Math.max(1, numero(opzioni.altezza, 1));
  const areaPagina = larghezza * altezza;
  const controlli: ControlloDisegno[] = [];

  // Lo sfondo: l'oggetto che copre (quasi) tutto il foglio. Serve al contrasto
  // del testo — senza, si confronterebbe il testo col bianco anche su una
  // pagina nera.
  const fondo = tutti.find((o) => {
    const w = numero(o.width) * numero(o.scaleX, 1);
    const h = numero(o.height) * numero(o.scaleY, 1);
    return w * h >= areaPagina * 0.92;
  });
  const coloreFondo = typeof fondo?.fill === "string" ? fondo.fill : "#ffffff";

  // ── TESTO LEGGIBILE ────────────────────────────────────────────────────────
  // Due modi di essere illeggibile: troppo piccolo, o troppo poco staccato dal
  // fondo. La soglia sul corpo è **relativa al foglio**: 12pt su un biglietto
  // da visita si leggono, su un manifesto 1000×1400 sono un capello.
  const testi = oggetti.filter((o) => TIPI_TESTO.has(String(o.type ?? "")));
  if (testi.length) {
    const minimoCorpo = altezza * 0.012; // 1,2% dell'altezza del foglio
    let illeggibili = 0;
    for (const testo of testi) {
      const corpo = corpoEffettivo(testo);
      if (corpo > 0 && corpo < minimoCorpo) {
        illeggibili += 1;
        continue;
      }
      const rapporto = contrasto(testo.fill, coloreFondo);
      // `null` = testo su una foto o su un gradiente: non si giudica, non si
      // penalizza. Un verdetto inventato è peggio di un verdetto mancante.
      if (rapporto !== null && rapporto < 4.5) illeggibili += 1;
    }
    controlli.push({
      id: "testo",
      esito: illeggibili ? "warn" : "ok",
      quante: illeggibili,
    });
  }

  // ── COLORI EQUILIBRATI ─────────────────────────────────────────────────────
  // Non «i colori sono belli» — non è misurabile. È «quanti ne stai usando»:
  // oltre sei tinte distinte un disegno smette di avere una tavolozza e comincia
  // ad avere una cronologia. Sei è il numero della tavolozza del Brand Kit meno
  // i due neutri.
  const tavolozza = new Set<string>();
  for (const o of oggetti) {
    const c = canaliDi(o.fill);
    if (c) tavolozza.add(c.join(","));
  }
  if (tavolozza.size) {
    controlli.push({
      id: "colori",
      esito: tavolozza.size > 6 ? "warn" : "ok",
      quante: tavolozza.size,
    });
  }

  // ── BRAND APPLICATO ────────────────────────────────────────────────────────
  // Solo se un Brand Kit con colori esiste: senza, non c'è termine di paragone
  // e il controllo NON compare — a valle resterà «Non verificato».
  const brand = (opzioni.coloriBrand ?? [])
    .map((c) => canaliDi(c))
    .filter((c): c is [number, number, number] => !!c)
    .map((c) => c.join(","));
  if (brand.length && tavolozza.size) {
    const usati = [...tavolozza].filter((c) => brand.includes(c)).length;
    // Basta UN colore del kit: pretendere che tutto il disegno sia di marca
    // trasformerebbe il controllo in un divieto di usare altri colori.
    controlli.push({ id: "brand", esito: usati ? "ok" : "warn", quante: usati });
  }

  // ── MARGINI ────────────────────────────────────────────────────────────────
  // Elementi che escono dal foglio o lo sfiorano. Gli sfondi a pagina piena
  // sono esclusi: escono APPOSTA, ed è la ragione per cui esistono.
  const bordo = Math.min(larghezza, altezza) * 0.02;
  let fuori = 0;
  for (const o of oggetti) {
    const w = numero(o.width) * numero(o.scaleX, 1);
    const h = numero(o.height) * numero(o.scaleY, 1);
    if (w * h >= areaPagina * 0.92) continue;
    const x = numero(o.left);
    const y = numero(o.top);
    if (x < bordo || y < bordo || x + w > larghezza - bordo || y + h > altezza - bordo) {
      fuori += 1;
    }
  }
  controlli.push({ id: "margini", esito: fuori ? "warn" : "ok", quante: fuori });

  // ── RISOLUZIONE ────────────────────────────────────────────────────────────
  // Un'immagine ingrandita oltre i suoi pixel si sgrana, e si vede solo in
  // stampa o nell'export — cioè quando è tardi. 1,3× è la soglia oltre la quale
  // l'occhio se ne accorge su carta.
  const immagini = oggetti.filter((o) => String(o.type ?? "") === "image");
  if (immagini.length) {
    const sgranate = immagini.filter(
      (o) => Math.max(numero(o.scaleX, 1), numero(o.scaleY, 1)) > 1.3,
    ).length;
    controlli.push({
      id: "risoluzione",
      esito: sgranate ? "warn" : "ok",
      quante: sgranate,
    });
  }

  return { v: 1, controlli };
};

/** Verdetto → stringa breve da salvare accanto al progetto (decine di byte). */
export const serializzaAudit = (audit: AuditDisegno): string =>
  JSON.stringify({
    v: audit.v,
    c: audit.controlli.map((x) => [x.id, x.esito === "ok" ? 1 : 0, x.quante ?? 0]),
  });

/** E ritorno. Un valore rovinato dà «nessun controllo», non un errore. */
export const leggiAudit = (grezzo: unknown): AuditDisegno | null => {
  if (typeof grezzo !== "string" || !grezzo.trim()) return null;
  try {
    const o = JSON.parse(grezzo) as { v?: number; c?: unknown };
    if (o?.v !== 1 || !Array.isArray(o.c)) return null;
    const controlli = o.c
      .filter((r): r is [string, number, number] => Array.isArray(r) && r.length >= 2)
      .map((r) => ({
        id: String(r[0]) as IdControllo,
        esito: (r[1] ? "ok" : "warn") as EsitoControllo,
        quante: Number(r[2]) || 0,
      }));
    return { v: 1, controlli };
  } catch {
    return null;
  }
};
