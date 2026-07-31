// ─────────────────────────────────────────────────────────────────────────────
// LE ICONE, RESE IN TRACCIATI LATO SERVER (31/7, voce 18).
//
// ── PERCHE' NON BASTAVA UN ELENCO DI NOMI ──
// Le 48 icone del pannello Elementi sono componenti React (`react-icons`): non
// esiste un file `.svg` da leggere, il disegno vive dentro il componente. Nel
// browser l'editor fa `renderToStaticMarkup(<Icon/>)` e passa l'SVG a Fabric —
// qui si fa **la stessa identica cosa**, che e' la ragione per cui l'icona
// creata dall'assistente e' la STESSA che si ottiene cliccandola nel pannello.
//
// ── PERCHE' UN TRACCIATO E NON UN'IMMAGINE ──
// Incollare l'SVG come immagine sarebbe piu' corto e darebbe un'icona **morta**:
// non si ricolora, non si ingrandisce senza sgranare, non si modifica. Un
// elemento che somiglia a quello dell'editor senza esserlo e' peggio di uno che
// manca. Estraendo il tracciato si ottiene un oggetto Fabric vero.
//
// ── PERCHE' NON SI USA `renderToStaticMarkup` ──
// Era la prima versione, ed e' quella che fa l'editor nel browser. **Il build
// di Next la rifiuta**: importare `react-dom/server` dentro il grafo delle
// rotte e' un errore bloccante, e l'ho scoperto con `npm run build` rosso —
// non da `tsc`, che era pulito.
//
// Non serve un renderer. I componenti di `react-icons` **tornano gia'**
// l'albero: chiamandoli come funzioni normali si ottiene un elemento React con
// `props.attr.viewBox` e i figli `<path d=…>` dentro. Nessuna dipendenza,
// nessun rendering, e lo stesso identico disegno del pannello.
//
// ── PERCHE' IL RISULTATO SI RICORDA ──
// Le stesse icone tornano continuamente (un'automazione che fa cento post usa
// sempre Instagram e WhatsApp). La memoria e' un `Map` di quarantotto voci al
// massimo: non cresce.
// ─────────────────────────────────────────────────────────────────────────────

import {
  FaBolt, FaCalendarAlt, FaCamera, FaCar, FaCheckCircle, FaClock, FaCloud,
  FaCoffee, FaCrown, FaCut, FaDumbbell, FaEnvelope, FaFacebookF, FaFire,
  FaGem, FaGift, FaGlobe, FaHome, FaIceCream, FaInstagram, FaLeaf,
  FaLightbulb, FaLinkedinIn, FaMapMarkerAlt, FaMedal, FaMoon, FaMusic,
  FaPaintBrush, FaPaw, FaPercent, FaPhone, FaPizzaSlice, FaPlane, FaPlay,
  FaQuoteLeft, FaShoppingBag, FaShoppingCart, FaSmile, FaStore, FaSun,
  FaTag, FaThumbsUp, FaTrophy, FaTwitter, FaUmbrella, FaWhatsapp, FaWrench,
  FaYoutube,
} from "react-icons/fa";

/**
 * I nomi con cui un assistente chiede un'icona.
 *
 * Sono parole, non numeri: nel pannello l'icona si sceglie per indice, ma un
 * indice in una richiesta e' illeggibile e si rompe il giorno in cui qualcuno
 * riordina l'elenco. `"instagram"` no.
 */
const CATALOGO = {
  instagram: FaInstagram, facebook: FaFacebookF, twitter: FaTwitter,
  youtube: FaYoutube, whatsapp: FaWhatsapp, linkedin: FaLinkedinIn,
  fulmine: FaBolt, fuoco: FaFire, regalo: FaGift, etichetta: FaTag,
  carrello: FaShoppingCart, borsa: FaShoppingBag, negozio: FaStore,
  sconto: FaPercent, corona: FaCrown, diamante: FaGem, trofeo: FaTrophy,
  medaglia: FaMedal, pollice: FaThumbsUp, sorriso: FaSmile, foto: FaCamera,
  musica: FaMusic, riproduci: FaPlay, posizione: FaMapMarkerAlt,
  telefono: FaPhone, email: FaEnvelope, mondo: FaGlobe,
  calendario: FaCalendarAlt, orologio: FaClock, spunta: FaCheckCircle,
  virgolette: FaQuoteLeft, lampadina: FaLightbulb, foglia: FaLeaf,
  sole: FaSun, luna: FaMoon, nuvola: FaCloud, ombrello: FaUmbrella,
  caffe: FaCoffee, pizza: FaPizzaSlice, gelato: FaIceCream, auto: FaCar,
  aereo: FaPlane, casa: FaHome, zampa: FaPaw, palestra: FaDumbbell,
  forbici: FaCut, chiave: FaWrench, pennello: FaPaintBrush,
} as const;

export type NomeIcona = keyof typeof CATALOGO;

/** I nomi ammessi, per lo schema. Ordinati: l'elenco lo legge un umano. */
export const NOMI_ICONE = Object.keys(CATALOGO).sort() as [string, ...string[]];

export interface IconaRisolta {
  /** Il tracciato, cioè l'attributo `d` del primo `<path>`. */
  path: string;
  /** Il riquadro nativo dell'icona: serve per scalarla alla misura chiesta. */
  lato: number;
}

const memoria = new Map<string, IconaRisolta | null>();

/**
 * Rende l'icona e ne estrae il tracciato. `null` se il nome non esiste.
 *
 * Torna `null` invece di lanciare: chi chiama deve poter **saltare** quel
 * livello e dirlo, come per un'immagine senza asset. Un'eccezione qui
 * butterebbe via l'intero progetto per un'icona sbagliata.
 */
export const risolviIcona = (nome: string): IconaRisolta | null => {
  if (memoria.has(nome)) return memoria.get(nome) ?? null;
  const Componente = (CATALOGO as Record<string, unknown>)[nome];
  if (!Componente) {
    memoria.set(nome, null);
    return null;
  }
  let esito: IconaRisolta | null = null;
  try {
    // Il componente si CHIAMA, non si rende: torna un elemento React con
    // `props.attr.viewBox` e i figli gia' pronti.
    const elemento = (Componente as (p: object) => unknown)({}) as {
      props?: { attr?: { viewBox?: string }; children?: unknown };
    };
    const figli = elemento?.props?.children;
    const elenco = Array.isArray(figli) ? figli : [figli];
    // Piu' tracciati si uniscono in uno solo: Fabric disegna un `path` con la
    // regola pari-dispari, quindi i buchi (il quadratino dentro una «a», il
    // cerchio dell'obiettivo) restano buchi. Prendere solo il primo darebbe
    // icone mutilate — e non darebbe nessun errore.
    const tracciati = elenco
      .map((f) => (f as { props?: { d?: string } })?.props?.d)
      .filter((d): d is string => typeof d === "string" && d.length > 0);
    if (tracciati.length) {
      // Il `viewBox` dice la misura nativa: senza, un'icona 512 disegnata in un
      // riquadro 24 esce microscopica — e non da' nessun errore.
      const vb = elemento?.props?.attr?.viewBox?.split(/\s+/) ?? [];
      const w = Number(vb[2]);
      const h = Number(vb[3]);
      esito = {
        path: tracciati.join(" "),
        lato: Number.isFinite(w) && Number.isFinite(h) ? Math.max(w, h) : 512,
      };
    }
  } catch {
    esito = null;
  }
  memoria.set(nome, esito);
  return esito;
};
