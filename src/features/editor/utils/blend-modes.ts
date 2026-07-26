// ─────────────────────────────────────────────────────────────────────────────
// MODALITÀ DI FUSIONE FRA LIVELLI (26/7 — voce A3 dell'analisi concorrenza).
//
// Dicono **come** un livello si mescola con quello sotto invece di coprirlo.
// «Moltiplica» scurisce come un pennarello su carta, «Scherma» schiarisce come
// una luce puntata. Sono il modo con cui si fa un'ombra credibile, un timbro su
// una foto, un colore che tinge senza cancellare.
//
// Le hanno tutti: Canva, Photopea, Figma, e anche i cloni open-source. Noi le
// **leggevamo già** dai file Photoshop importati — `globalCompositeOperation`
// compariva solo negli importatori — ma non c'era modo di sceglierle. Un dato
// che il programma capisce e l'utente non può toccare è mezzo lavoro.
//
// ── PERCHÉ SOLO OTTO ──
// Il canvas ne offre 26, comprese cose come `xor` e `destination-atop` che
// servono ai programmatori e a nessun altro. Un elenco di 26 voci in un menu è
// un elenco che non si legge: qui ci sono le otto che si usano davvero, con il
// nome in italiano e una riga che dice **a cosa servono**, non cosa fanno.
//
// Modulo puro: nessun canvas, nessun Fabric. Si verifica per intero.
// ─────────────────────────────────────────────────────────────────────────────

export interface BlendMode {
  /** Il valore che va in `globalCompositeOperation`. */
  id: string;
  label: string;
  /** A cosa serve, non come funziona. Va sotto la voce nel menu. */
  hint: string;
}

export const BLEND_MODES: readonly BlendMode[] = [
  {
    id: "source-over",
    label: "Normale",
    hint: "Copre quello che sta sotto, come un adesivo.",
  },
  {
    id: "multiply",
    label: "Moltiplica",
    hint: "Scurisce. Il bianco sparisce: è quella per le ombre e per un timbro su una foto.",
  },
  {
    id: "screen",
    label: "Scherma",
    hint: "Schiarisce. Il nero sparisce: è quella per luci, bagliori e fuochi d'artificio.",
  },
  {
    id: "overlay",
    label: "Sovrapponi",
    hint: "Scurisce le zone scure e schiarisce le chiare: aumenta il contrasto senza spegnere i colori.",
  },
  {
    id: "darken",
    label: "Scurisci",
    hint: "Tiene solo il più scuro fra i due livelli.",
  },
  {
    id: "lighten",
    label: "Schiarisci",
    hint: "Tiene solo il più chiaro fra i due livelli.",
  },
  {
    id: "color-dodge",
    label: "Scolora",
    hint: "Schiarisce con forza e satura: usala poca, brucia in fretta.",
  },
  {
    id: "difference",
    label: "Differenza",
    hint: "Inverte dove i due livelli sono diversi: effetto pellicola in negativo.",
  },
] as const;

/** Il valore predefinito: nessuna fusione, il livello copre e basta. */
export const DEFAULT_BLEND = "source-over";

export const isBlendMode = (value: unknown): boolean =>
  BLEND_MODES.some((mode) => mode.id === value);

/**
 * La modalità di un oggetto, normalizzata.
 *
 * Un file Photoshop può portare dentro una fusione che noi non offriamo — il
 * canvas ne ha 26. In quel caso si **conserva il valore** ma si mostra
 * «Normale» nel menu: cambiare in silenzio l'aspetto di un file importato
 * sarebbe peggio che ammettere di non avere quella voce.
 */
export const readBlend = (value: unknown): string =>
  isBlendMode(value) ? String(value) : DEFAULT_BLEND;

/**
 * Il testo di avviso quando l'oggetto ha una fusione che non sappiamo mostrare.
 * Stringa vuota se non c'è niente da dire.
 */
export const blendNotice = (value: unknown): string => {
  const raw = typeof value === "string" ? value : "";
  if (!raw || raw === DEFAULT_BLEND || isBlendMode(raw)) return "";
  return `Questo livello usa una fusione importata («${raw}») che non è fra le nostre: resta com'è finché non ne scegli un'altra.`;
};
