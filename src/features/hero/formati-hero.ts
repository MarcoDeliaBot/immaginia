// ─────────────────────────────────────────────────────────────────────────────
// HERO E BANNER WEB — il registro dei formati (31/7, richiesta di Marco).
//
//   «Tra i formati tra cui scegliere, manca il formato HERO.»
//
// ── PERCHÉ UN FILE SOLO, E NON DUE ELENCHI ──
// Le misure dei social hanno già imparato questa lezione il 29/7: stavano
// dentro `new-design-dialog.tsx` e sono state spostate in `lib/social-formats.ts`
// perché il dialogo e il menu «Post social» ne avevano bisogno tutti e due. Due
// elenchi della stessa misura vogliono dire aggiornarne uno solo il giorno che
// cambia — e **una misura sbagliata non dà errore**: si scopre a pubblicazione
// fatta. Quindi le hero nascono già in un posto solo, prima che il secondo
// consumatore esista.
//
// ── LE MISURE, E DA DOVE VENGONO ──
// 16:9 (1600×900, 1920×1080) è la proporzione delle immagini di testata di
// articoli e blog. 1200×630 è la misura di Open Graph, cioè l'anteprima che
// compare quando un articolo viene incollato in una chat o su un social.
// 1600×500 e 800×1200 sono i banner Shopify della guida 2026.
//
// ── LA NOTA SHOPIFY NON È UNA CAUTELA GENERICA ──
// La documentazione Shopify dice che i banner a tutta larghezza vengono
// **adattati dal tema**, e ritagliati in modo diverso su schermi diversi.
// Promettere che il risultato sarà identico ovunque sarebbe una bugia
// verificabile: chi carica il banner e lo vede tagliato darebbe la colpa a noi.
// Meglio dirlo prima, e dire anche cosa fare — tenere il contenuto importante
// al centro.
//
// ── QUELLO CHE QUI NON C'È, E PERCHÉ ──
// Il preset **Shopify Hero Responsive** (una coppia desktop+mobile dentro lo
// stesso progetto) NON è in questo elenco, e non è una dimenticanza: oggi non è
// costruibile. `PageState` (`editor/utils/pages.ts`) ha `id`, `nome` e `json` —
// **nessuna misura per pagina** — e `projects` ha UNA sola coppia
// `width`/`height` per l'intero progetto. Due tavole di misure diverse nello
// stesso progetto richiedono prima quella modifica al modello dati.
// Metterlo qui come pulsante che crea due tavole della stessa misura sarebbe
// esattamente il «pulsante finto» che la richiesta vieta. È in coda, scritto.
// ─────────────────────────────────────────────────────────────────────────────

import type { TranslationKey } from "@/lib/i18n";
// voce 32: questo modulo porta le chiavi np.*, quindi le registra:
// chi importa i formati riceve anche il loro dizionario inglese
import { enNp } from "@/lib/i18n/en-np";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

registraDizionarioExtra(enNp);

/** Dove finirà l'immagine: cambia la nota e le zone sicure, non la misura. */
export type PiattaformaHero = "web" | "social" | "shopify";

export interface FormatoHero {
  /** Chiave i18n, presente in tutti e 32 i dizionari. */
  key: TranslationKey;
  w: number;
  h: number;
  piattaforma: PiattaformaHero;
  /** Parole con cui si cerca (accent-insensitive), come per gli altri formati. */
  extra?: string[];
}

export const FORMATI_HERO: FormatoHero[] = [
  // L'ordine è quello in cui li sceglie chi scrive: prima l'articolo, che è il
  // caso comune; Shopify in fondo perché riguarda chi ha un negozio.
  {
    key: "np.f.heroArticolo",
    w: 1600,
    h: 900,
    piattaforma: "web",
    extra: ["hero", "articolo", "blog", "testata", "16:9", "copertina"],
  },
  {
    key: "np.f.heroFullHd",
    w: 1920,
    h: 1080,
    piattaforma: "web",
    extra: ["hero", "full hd", "1080", "tutta larghezza", "16:9"],
  },
  {
    key: "np.f.heroOpenGraph",
    w: 1200,
    h: 630,
    piattaforma: "social",
    extra: ["open graph", "og", "anteprima", "condivisione", "seo", "link"],
  },
  {
    key: "np.f.heroShopifyDesktop",
    w: 1600,
    h: 500,
    piattaforma: "shopify",
    extra: ["shopify", "negozio", "banner", "desktop", "panoramico"],
  },
  {
    key: "np.f.heroShopifyMobile",
    w: 800,
    h: 1200,
    piattaforma: "shopify",
    extra: ["shopify", "negozio", "banner", "telefono", "mobile", "verticale"],
  },
];

/** Le hero di Shopify mostrano la nota sul ritaglio del tema. Le altre no. */
export const vuoleNotaShopify = (f: FormatoHero): boolean =>
  f.piattaforma === "shopify";

// ── IL FORMATO PERSONALIZZATO ────────────────────────────────────────────────
// I limiti non sono decorativi. Un lato a zero dà un foglio che l'editor non
// sa disegnare; un lato enorme dà un canvas che il browser prova ad allocare e
// la scheda muore senza dire niente. Il tetto è lo stesso del dialogo dei
// formati (5000), perché due limiti diversi per la stessa domanda sono due
// limiti di cui uno prima o poi si dimentica.
export const LATO_MIN = 40;
export const LATO_MAX = 5000;

/**
 * Numero di pixel accettabile? Si rifiuta tutto ciò che non è un intero finito
 * dentro i limiti — compresi `NaN`, l'infinito e i decimali.
 *
 * I decimali si rifiutano invece di arrotondare: un foglio da 1600,5 px non
 * esiste, e arrotondare in silenzio vorrebbe dire consegnare una misura
 * diversa da quella scritta. Chi ha sbagliato a digitare deve vederlo.
 */
export const latoValido = (n: unknown): n is number =>
  typeof n === "number" &&
  Number.isInteger(n) &&
  n >= LATO_MIN &&
  n <= LATO_MAX;

export interface MisuraHero {
  w: number;
  h: number;
}

/**
 * Legge una misura scritta a mano. Torna `null` se non è utilizzabile, invece
 * di correggerla: la validazione che aggiusta di nascosto è la ragione per cui
 * poi si trovano progetti di misure che nessuno ha chiesto.
 */
export const leggiMisura = (
  larghezza: string,
  altezza: string,
): MisuraHero | null => {
  // `parseInt` accetterebbe "1600px" e "16,00": qui si pretende che la stringa
  // sia SOLO cifre, perché il campo è numerico e ciò che non è un numero è un
  // errore di battitura, non un valore da indovinare.
  const pulito = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s.trim()) : NaN);
  const w = pulito(larghezza);
  const h = pulito(altezza);
  if (!latoValido(w) || !latoValido(h)) return null;
  return { w, h };
};

/** Orizzontale, verticale o quadrata: serve a scegliere l'anteprima. */
export type OrientamentoHero = "orizzontale" | "verticale" | "quadrato";

export const orientamentoDi = ({ w, h }: MisuraHero): OrientamentoHero =>
  w === h ? "quadrato" : w > h ? "orizzontale" : "verticale";

/**
 * Il rapporto in forma leggibile («16:9»), o `null` quando non è uno dei
 * rapporti che le persone riconoscono.
 *
 * Si mostra solo quello che aiuta: «1600 × 900 (16:9)» dice qualcosa,
 * «1600 × 901 (1600:901)» è rumore che fa sembrare rotta l'interfaccia.
 */
const RAPPORTI_NOTI: ReadonlyArray<[number, number]> = [
  [16, 9],
  [4, 3],
  [3, 2],
  [1, 1],
  [2, 3],
  [3, 4],
  [9, 16],
  [21, 9],
];

export const rapportoLeggibile = ({ w, h }: MisuraHero): string | null => {
  if (w <= 0 || h <= 0) return null;
  const r = w / h;
  for (const [a, b] of RAPPORTI_NOTI) {
    // Tolleranza dello 0,5%: 1200×630 è 1,905 contro 1,904 di 40:21 — misure
    // vere che nessuno scriverebbe come frazione esatta.
    if (Math.abs(r - a / b) / (a / b) < 0.005) return `${a}:${b}`;
  }
  return null;
};
