// ─────────────────────────────────────────────────────────────────────────────
// CONTENUTI E TEMA DELLE PAGINE STATICHE (25/7) — variante B+A.
//
// Marco ha chiesto di poter cambiare "l'HTML o il tema" delle pagine statiche
// dal pannello. Ho scelto **B+A**: si modificano **contenuti strutturati**
// (testi, immagini, ordine e visibilità delle sezioni) e un **tema** fatto di
// token — non markup libero.
//
// Perché non l'HTML libero, che pure era una delle opzioni:
// · markup arbitrario salvato e reso su pagine pubbliche è **XSS permanente**:
//   chiunque ottenga l'accesso admin, anche per un minuto, lascia uno script
//   che gira nel browser di ogni visitatore, per sempre;
// · un tag non chiuso rompe la pagina per **tutti**, e te ne accorgi dai log;
// · con i blocchi si ottiene il 90% di ciò che serve davvero — cambiare
//   titoli, offerte, immagini, ordine, colori — senza nessuno dei due rischi.
//
// Questo modulo è **puro**: nessuna query, nessun accesso al database. Sa
// solo che forma hanno i contenuti, come validarli e come fondersi con i
// valori predefiniti. Il lato server sta in `lib/server/page-content-store.ts`.
// ─────────────────────────────────────────────────────────────────────────────

import {
  ripulisciSezioniHome,
  sezioniHomeVuote,
  type SezioniHome,
} from "@/lib/home-sezioni";

/**
 * Le pagine modificabili. Elenco chiuso: non si scrive su pagine arbitrarie.
 *
 * ⚠️ **UNA VOCE STA QUI SOLO SE LA PAGINA PUBBLICA LEGGE DAVVERO IL
 * CONTENUTO** (voce 90). Prima ce n'erano tre e una sola era servita:
 * `modelli` e `gallery` si modificavano, si pubblicavano, e nessuna pagina
 * le leggeva. Chi premeva «Pubblica» vedeva la conferma e poi il sito
 * identico a prima — il difetto peggiore, perché somiglia a un successo.
 *
 * Prima di aggiungere una voce: apri la pagina pubblica e verifica che
 * legga davvero il contenuto. Le forme ammesse sono due, e la differenza
 * non e' un dettaglio:
 *
 * · le landing chiamano `contenutoPubblicatoDiPagina(<slug>)` e rendono
 *   `<BlocchiPagina>` (le tre pagine-strumento lo fanno attraverso
 *   `ToolLanding`, a cui passano `pagina=<slug>`);
 * · **la home no**: legge `getPublishedPageContent("home")` dentro
 *   `app/(marketing)/localized-landing.tsx`, dove il contenuto va fuso con
 *   l'HTML della landing e con le traduzioni. Quel percorso esiste da
 *   luglio ed e' materia della voce 44.
 *
 * Se una pagina non fa ne' l'una ne' l'altra, la voce non va qui.
 * `tests/pagine-collegate.test.ts` verifica la corrispondenza slug per
 * slug, nel file giusto, accettando entrambe le forme.
 *
 * **`gallery` non c'è più.** È l'unica superficie client-side e i suoi testi
 * vengono da i18n, tradotti in 36 lingue: non esiste un consumer pubblico
 * che possa leggerla senza peggiorarla. Toglierla è la parte «oppure» della
 * regola: o si serve davvero, o non si dichiara.
 */
export const EDITABLE_PAGES = {
  home: { label: "Homepage", path: "/" },
  modelli: { label: "Modelli", path: "/modelli" },
  prezzi: { label: "Prezzi", path: "/prezzi" },
  collage: { label: "Collage", path: "/collage" },
  diagrammi: { label: "Diagrammi", path: "/diagrammi" },
  "immaginia-vs-canva": {
    label: "Immaginia vs Canva",
    path: "/immaginia-vs-canva",
  },
  sottotitoli: { label: "Sottotitoli", path: "/sottotitoli" },
  "rimuovi-sfondo": { label: "Rimuovi sfondo", path: "/rimuovi-sfondo" },
  prova: { label: "Prova", path: "/prova" },
  beta: { label: "Beta", path: "/beta" },
  changelog: { label: "Novità", path: "/changelog" },
} as const;

export type EditablePage = keyof typeof EDITABLE_PAGES;

export const isEditablePage = (value: string): value is EditablePage =>
  Object.prototype.hasOwnProperty.call(EDITABLE_PAGES, value);

/** Un blocco di contenuto: testo semplice, mai markup. */
export interface PageBlock {
  id: string;
  /** Titolo della sezione. */
  heading: string;
  /** Testo di accompagnamento. */
  body: string;
  /** Etichetta del pulsante, se la sezione ne ha uno. */
  ctaLabel?: string;
  /** Destinazione del pulsante: solo percorsi interni (vedi safeHref). */
  ctaHref?: string;
  /** Immagine: solo percorsi interni o https. */
  image?: string;
  /** false = la sezione non viene mostrata, senza perdere il contenuto. */
  visible: boolean;
}

/** Tema: token, non CSS. Un colore sbagliato è brutto, non pericoloso. */
export interface PageTheme {
  /** Colore principale in formato #rrggbb. */
  accent: string;
  /** Colore di sfondo in formato #rrggbb. */
  background: string;
  /** Raggio degli angoli in px (0-32). */
  radius: number;
  /** Densità del testo: influenza dimensioni e spaziature. */
  density: "compatta" | "normale" | "ariosa";
}

/**
 * Riscrittura di una sezione che esiste GIÀ nella pagina (26/7).
 * I blocchi aggiungono sezioni nuove; questo cambia il testo di quelle
 * storiche, che prima si potevano toccare solo modificando l'HTML.
 */
export interface SectionOverride {
  heading?: string;
  body?: string;
}

export interface PageContent {
  blocks: PageBlock[];
  /**
   * Assente sulle pagine che il tema non lo applicano. Vedi
   * `PAGINE_CON_TEMA`: è facoltativo perché la sua assenza è un fatto da
   * rappresentare, non un caso da dimenticare.
   */
  theme?: PageTheme;
  /** Chiave = `data-od-id` della sezione nella landing. */
  sections?: Record<string, SectionOverride>;
  /**
   * Le sezioni storiche della homepage in forma strutturata (voce 44, 13/8):
   * testi per lingua, pulsanti, immagini, ordine e visibilità.
   *
   * ⚠️ **Non sostituisce `sections` qui sopra: la supera.** `sections` sa
   * riscrivere titolo e primo paragrafo di cinque sezioni, per tutte le lingue
   * insieme; questo sa riscrivere quarantacinque campi, lingua per lingua, e
   * sa anche spostarle e nasconderle. Le due convivono perché un contenuto
   * salvato prima del 13/8 deve continuare a comportarsi esattamente come
   * prima finché qualcuno non lo migra dal pannello.
   *
   * ⚠️ **Solo sulla home**, e per la stessa ragione del tema qui sopra: le
   * altre pagine modificabili non hanno le sette sezioni storiche descritte in
   * `home-sezioni.ts`, quindi salvarci dentro questo modello vorrebbe dire
   * scrivere nel database un valore che nessuno leggerà mai.
   */
  home?: SezioniHome;
}

/**
 * Le pagine che il tema lo **applicano davvero**.
 *
 * I token del tema (`--page-accent`, `--page-background`, `--page-radius`)
 * oggi li legge solo `.page-block*` in `immaginia-landing.css`, e
 * `--page-scale` non li legge nessuno. La home li porta sul proprio
 * involucro da luglio; le landing aggiunte con la voce 90 no.
 *
 * Finché è così, **offrire il tema su quelle pagine sarebbe una promessa
 * falsa**: l'admin cambia colore, «Pubblica» conferma, e il pubblico resta
 * identico. È lo stesso difetto che la voce 90 è nata per togliere, quindi
 * il tema si salva solo dove qualcuno lo consuma. Quando una pagina
 * imparerà ad applicarlo, si aggiunge qui — e non prima.
 */
export const PAGINE_CON_TEMA: readonly EditablePage[] = ["home"];

export const paginaUsaTema = (page: EditablePage): boolean =>
  PAGINE_CON_TEMA.includes(page);

/** Le sezioni storiche che si possono riscrivere, con un nome leggibile. */
export const LANDING_SECTIONS = [
  { id: "hero", label: "Apertura (titolo grande)" },
  { id: "gratis", label: "Le tre funzioni gratuite" },
  { id: "how", label: "Come funziona" },
  { id: "prezzi", label: "Gratis e Pro" },
  { id: "close", label: "Chiusura (invito finale)" },
] as const;

export type LandingSectionId = (typeof LANDING_SECTIONS)[number]["id"];

/** L'unica sezione storica delle landing a colonna singola: l'apertura. */
export const SEZIONI_APERTURA = [
  { id: "hero", label: "Apertura (titolo e sommario)" },
] as const;

/**
 * Quali sezioni si possono riscrivere, **pagina per pagina**.
 *
 * Serve a non mostrare nel pannello campi che il server poi scarta: la home
 * ha cinque sezioni storiche col loro `data-od-id`, le landing a colonna
 * singola ne hanno una. Prima l'editor offriva le cinque della home su ogni
 * pagina, e su `/prezzi` quattro riscritture su cinque non avevano nessun
 * posto dove applicarsi: si salvavano e sparivano.
 */
export const SEZIONI_PER_PAGINA: Record<
  EditablePage,
  readonly { readonly id: string; readonly label: string }[]
> = {
  home: LANDING_SECTIONS,
  modelli: SEZIONI_APERTURA,
  prezzi: SEZIONI_APERTURA,
  collage: SEZIONI_APERTURA,
  diagrammi: SEZIONI_APERTURA,
  "immaginia-vs-canva": SEZIONI_APERTURA,
  sottotitoli: SEZIONI_APERTURA,
  "rimuovi-sfondo": SEZIONI_APERTURA,
  prova: SEZIONI_APERTURA,
  beta: SEZIONI_APERTURA,
  changelog: SEZIONI_APERTURA,
};

export const DEFAULT_THEME: PageTheme = {
  accent: "#7C3AED",
  background: "#FFFFFF",
  radius: 16,
  density: "normale",
};

const HEX = /^#[0-9a-f]{6}$/i;

const clampNumber = (value: unknown, min: number, max: number, fallback: number) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
};

const text = (value: unknown, max: number): string =>
  String(value ?? "")
    .replace(/[\x00-\x1F\x7F]/g, " ") // caratteri di controllo
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

/**
 * Destinazione ammessa per un pulsante: **solo percorsi interni**.
 * Non è pedanteria: un `javascript:` in un href è esecuzione di codice, e un
 * link esterno arbitrario dal pannello è un vettore di phishing sulle nostre
 * pagine pubbliche. Qualunque cosa non inizi con `/` viene scartata.
 */
export const safeHref = (value: unknown): string | undefined => {
  const raw = text(value, 200);
  if (!raw) return undefined;
  if (!raw.startsWith("/") || raw.startsWith("//")) return undefined;
  return raw;
};

/**
 * Immagine ammessa: percorso interno oppure https. `data:` è escluso — una
 * data URL può contenere SVG con script.
 */
export const safeImage = (value: unknown): string | undefined => {
  const raw = text(value, 500);
  if (!raw) return undefined;
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  if (/^https:\/\/[^\s"']+$/i.test(raw)) return raw;
  return undefined;
};

export const sanitizeTheme = (input: unknown): PageTheme => {
  const value = (input ?? {}) as Partial<PageTheme>;
  const density = value.density;
  return {
    accent: HEX.test(String(value.accent)) ? String(value.accent) : DEFAULT_THEME.accent,
    background: HEX.test(String(value.background))
      ? String(value.background)
      : DEFAULT_THEME.background,
    radius: clampNumber(value.radius, 0, 32, DEFAULT_THEME.radius),
    density:
      density === "compatta" || density === "ariosa" || density === "normale"
        ? density
        : DEFAULT_THEME.density,
  };
};

export const MAX_BLOCKS = 12;

export const sanitizeBlock = (input: unknown, index: number): PageBlock => {
  const value = (input ?? {}) as Partial<PageBlock>;
  return {
    id: text(value.id, 40) || `blocco-${index + 1}`,
    heading: text(value.heading, 120),
    body: text(value.body, 600),
    ctaLabel: text(value.ctaLabel, 40) || undefined,
    ctaHref: safeHref(value.ctaHref),
    image: safeImage(value.image),
    // `visible` assente = visibile: un blocco nuovo non deve sparire.
    visible: value.visible !== false,
  };
};

/**
 * Ripulisce qualunque cosa arrivi dal pannello o dal database. Non lancia mai:
 * un contenuto illeggibile equivale a "nessun contenuto", e la pagina userà i
 * suoi testi predefiniti.
 */
const sanitizeSections = (
  input: unknown,
  page?: EditablePage,
): Record<string, SectionOverride> | undefined => {
  if (!input || typeof input !== "object") return undefined;
  const clean: Record<string, SectionOverride> = {};
  // Senza `page` restano le sezioni della home: è il comportamento di
  // prima, e serve a chi rilegge una riga storica di cui non conosce più
  // la pagina.
  const ammesse = page
    ? SEZIONI_PER_PAGINA[page] ?? SEZIONI_APERTURA
    : LANDING_SECTIONS;
  for (const section of ammesse) {
    const value = (input as Record<string, unknown>)[section.id];
    if (!value || typeof value !== "object") continue;
    const heading = String((value as SectionOverride).heading ?? "").slice(0, 200).trim();
    const body = String((value as SectionOverride).body ?? "").slice(0, 900).trim();
    // Solo le sezioni note, e solo se c'è davvero qualcosa: una riscrittura
    // vuota deve lasciare il testo originale, non cancellarlo.
    if (heading || body) clean[section.id] = { heading, body };
  }
  return Object.keys(clean).length ? clean : undefined;
};

export const sanitizePageContent = (
  input: unknown,
  page?: EditablePage,
): PageContent => {
  const value = (input ?? {}) as Partial<PageContent>;
  const blocks = Array.isArray(value.blocks) ? value.blocks : [];
  // Senza `page` il tema resta: è il comportamento storico, e vale per chi
  // rilegge una riga di cui non conosce la pagina. Con `page`, il tema
  // sopravvive solo dove qualcuno lo applica: così non finisce nel
  // database un valore che nessuno leggerà mai.
  const tema = !page || paginaUsaTema(page) ? sanitizeTheme(value.theme) : undefined;
  // Stessa regola del tema, e stesso motivo: solo la home ha le sezioni
  // storiche descritte, quindi altrove questo modello non ha dove applicarsi.
  // Un modello vuoto non si conserva: `undefined` vuol dire «la home è quella
  // di sempre», ed è ciò che deve restare scritto finché nessuno tocca niente.
  const home =
    !page || page === "home" ? ripulisciSezioniHome(value.home) : undefined;
  return {
    blocks: blocks.slice(0, MAX_BLOCKS).map(sanitizeBlock),
    ...(tema ? { theme: tema } : {}),
    sections: sanitizeSections(value.sections, page),
    home: !home || sezioniHomeVuote(home) ? undefined : home,
  };
};

/**
 * Un blocco che il pubblico vedrebbe davvero.
 *
 * Nascosto, oppure senza titolo e senza testo, non e' una sezione: e' spazio
 * vuoto. La definizione sta qui, in un posto solo, perche' due punti la
 * usano e devono usarne UNA: chi decide se c'e' qualcosa da pubblicare, e
 * chi disegna i blocchi. Quando erano separate non coincidevano — si poteva
 * pubblicare un blocco vuoto, il server diceva ok, e la pagina non mostrava
 * niente.
 */
export const bloccoVisibile = (blocco: PageBlock): boolean =>
  blocco.visible !== false &&
  Boolean((blocco.heading ?? "").trim() || (blocco.body ?? "").trim());

/** Il messaggio di rifiuto quando non c'e' proprio niente da mostrare. */
export const NIENTE_DA_SALVARE =
  "serve almeno una sezione visibile o una riscrittura";

/**
 * C'e' qualcosa da mettere in vetrina?
 *
 * Prima si pretendeva almeno un blocco, e questo rendeva impossibile
 * pubblicare una pagina fatta di **sole riscritture** — che e' esattamente
 * cio' che serve per cambiare il titolo di `/prezzi` senza aggiungere
 * sezioni. E si accontentava di un blocco QUALUNQUE, anche vuoto o
 * nascosto: il salvataggio riusciva e la pagina restava identica.
 *
 * Il criterio e' quello che conta: **verrebbe fuori qualcosa?**
 *
 * Vive nel modulo puro, non in quello server, perche' la usa anche il
 * pannello — che e' `use client`. Importarla da `lib/server` significava
 * spedire drizzle-orm al browser per una riga di logica.
 */
export const cSonoContenuti = (contenuto: PageContent): boolean =>
  contenuto.blocks.some(bloccoVisibile) ||
  !!contenuto.sections ||
  // ⚠️ Senza questo terzo caso la voce 44 sarebbe **spenta in silenzio**: una
  // home fatta di sole riscritture strutturate — nessun blocco nuovo, nessuna
  // `sections` vecchia — verrebbe rifiutata dal salvataggio e scartata dalla
  // rilettura, cioè esattamente la stessa famiglia di difetto che questa
  // funzione è nata per chiudere.
  !!contenuto.home;

/** Rilegge il JSON salvato in colonna, tollerando qualunque schifezza. */
export const parsePageContent = (
  stored: unknown,
  page?: EditablePage,
): PageContent | null => {
  if (typeof stored !== "string" || !stored.trim()) return null;
  try {
    const parsed = JSON.parse(stored);
    const clean = sanitizePageContent(parsed, page);
    // Un contenuto che non mostrerebbe niente non deve sostituire i testi
    // predefiniti: significherebbe svuotare la pagina per un salvataggio a
    // vuoto. Con almeno una riscrittura invece serve, anche senza blocchi.
    //
    // Si usa `cSonoContenuti`, la STESSA regola del salvataggio e del
    // pannello. Qui prima si contavano i blocchi e basta: una riga storica
    // con un solo blocco vuoto — o nascosto — tornava indietro come
    // contenuto buono, e la pagina restava senza niente da mostrare pur
    // avendo smesso di usare i suoi testi.
    return cSonoContenuti(clean) ? clean : null;
  } catch {
    return null;
  }
};

/** Da tema a variabili CSS: nessuna regola arbitraria, solo valori. */
export const themeToCssVariables = (theme: PageTheme): Record<string, string> => {
  const scale =
    theme.density === "compatta" ? 0.9 : theme.density === "ariosa" ? 1.15 : 1;
  return {
    "--page-accent": theme.accent,
    "--page-background": theme.background,
    "--page-radius": `${theme.radius}px`,
    "--page-scale": String(scale),
  };
};
