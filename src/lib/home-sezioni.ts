// ─────────────────────────────────────────────────────────────────────────────
// LE SEZIONI STORICHE DELLA HOMEPAGE, IN UN MODELLO MODIFICABILE (voce 44).
//
// Fino a oggi dal pannello si **aggiungevano** sezioni nuove alla home
// (`page-content.ts`, i «blocchi»), ma le sette sezioni storiche — apertura,
// vantaggi, le tre funzioni gratuite, come funziona, modelli, beta, chiusura —
// si potevano solo riscrivere per **titolo e primo paragrafo**, e nemmeno
// quello arrivava davvero in pagina (il motivo sta più sotto). Ordine,
// visibilità, pulsanti e immagini erano nel codice.
//
// Questo modulo dichiara **quali pezzi di quelle sezioni si possono cambiare**
// e in che forma. È volutamente un elenco chiuso: ogni campo modificabile è
// scritto qui, con il suo tipo e il suo limite. Quello che non è in questo
// elenco non si tocca dal pannello.
//
// ⚠️ **Niente markup dal database, e vale anche qui.** È la stessa regola dei
// blocchi (`page-content.ts`): dal pannello arrivano **valori** — righe di
// testo, un'etichetta, una destinazione interna, il nome di un'immagine del
// catalogo — e il markup lo scriviamo noi ogni volta. Un HTML libero salvato e
// reso su una pagina pubblica è XSS permanente: chi ottiene l'accesso admin
// anche per un minuto lascia uno script nel browser di ogni visitatore.
//
// ⚠️ **I testi sono per lingua, la struttura no.** Le home di marketing sono
// 37 (`landing-locales.ts`). Una riscrittura scritta in italiano non deve
// comparire sulla home giapponese: `testi` è indicizzato per lingua e senza
// ripiego fra lingue diverse — se per il giapponese non c'è una riscrittura,
// si usa il testo predefinito **giapponese**, mai quello italiano. Ordine,
// visibilità, destinazioni dei pulsanti e immagini invece non dipendono dalla
// lingua e valgono per tutte.
//
// Modulo **puro**: nessuna query, nessun accesso al database, nessun HTML.
// La resa sta in `home-sezioni-html.ts`, la persistenza in
// `lib/server/page-content-store.ts`.
// ─────────────────────────────────────────────────────────────────────────────

import { DEFAULT_LANDING_LOCALE, isLandingLocale } from "@/lib/landing-locales";

// ── I TIPI DI CAMPO ──────────────────────────────────────────────────────────

/**
 * `testo`      una riga sola (occhiello, titolo, etichetta di un pulsante)
 * `paragrafo`  più righe di testo semplice
 * `righe`      un titolo spezzato su più righe, con l'evidenza su alcune —
 *              è la forma dell'H1 di apertura, che non è una frase unica
 * `azione`     un pulsante: etichetta (per lingua) + destinazione (per tutte)
 * `destinazione` solo dove porta un collegamento, senza etichetta — serve dove
 *              il collegamento avvolge una scheda intera e non ha un testo suo
 * `immagine`   un'immagine **scelta dal catalogo**, non un indirizzo scritto
 */
export type TipoCampo =
  | "testo"
  | "paragrafo"
  | "righe"
  | "azione"
  | "destinazione"
  | "immagine";

export interface CampoSezione {
  /** Chiave stabile: è l'attributo `data-od-slot` nel markup. */
  chiave: string;
  /** Come si chiama nel pannello. In italiano: la console è una stanza privata. */
  etichetta: string;
  tipo: TipoCampo;
  /** Quanti caratteri al massimo. Sul tipo `righe` vale per ogni riga. */
  max: number;
  /**
   * Solo per le immagini che **non** stanno nel markup: il nome della variabile
   * CSS che le porta.
   *
   * La foto della campagna nell'apertura non è un `<img>`: la dipingono tre
   * regole di `immaginia-landing.css` — il livello sulla tela e le due
   * miniature «prima»/«dopo» del pannello rimuovi-sfondo. Metterla in uno slot
   * ne cambierebbe una sola su tre e le altre due resterebbero indietro.
   * Passando da una variabile cambiano tutte e tre insieme, e senza scelta
   * restano al valore di ripiego scritto nel CSS, cioè esattamente com'è oggi.
   */
  variabileCss?: string;
}

export interface SezioneStorica {
  id: string;
  /** Nome leggibile nel pannello. */
  etichetta: string;
  /** A che serve la sezione: si legge nel pannello prima di nasconderla. */
  descrizione: string;
  campi: CampoSezione[];
}

// ── IL REGISTRO ──────────────────────────────────────────────────────────────
//
// ⚠️ L'ordine di questo elenco è l'ordine **predefinito** della homepage, ed è
// quello del documento `_landing.html`. Un contenuto salvato senza ordine
// esplicito rende esattamente questa successione: è ciò che rende la migrazione
// invisibile a chi non tocca niente.
//
// ⚠️ Ogni `chiave` qui dentro deve esistere come `data-od-slot` nel markup reso,
// in **tutte e 37 le lingue**. Non è una raccomandazione: `tests/home-sezioni-
// html.test.ts` lo verifica lingua per lingua, perché le sezioni «beta» e
// «modelli» non arrivano da `_landing.html` ma vengono ricostruite a ogni resa
// (`landing-locales.ts` e `localized-landing.tsx`), e i vantaggi e le tre
// funzioni gratuite vengono ricostruiti per le lingue diverse dall'italiano
// (`landing-editorial.ts`). Quattro posti che devono restare d'accordo.

export const SEZIONI_HOME: SezioneStorica[] = [
  {
    id: "hero",
    etichetta: "Apertura",
    descrizione: "Il titolo grande, la frase sotto e i due pulsanti in cima.",
    campi: [
      { chiave: "hero.pill", etichetta: "Pillola sopra il titolo", tipo: "testo", max: 80 },
      { chiave: "hero.title", etichetta: "Titolo grande", tipo: "righe", max: 60 },
      { chiave: "hero.lead", etichetta: "Frase di presentazione", tipo: "paragrafo", max: 400 },
      { chiave: "hero.cta", etichetta: "Pulsante principale", tipo: "azione", max: 60 },
      { chiave: "hero.cta2", etichetta: "Pulsante secondario", tipo: "azione", max: 60 },
      { chiave: "hero.note", etichetta: "Riga di rassicurazione", tipo: "testo", max: 120 },
      {
        chiave: "hero.foto",
        etichetta: "Foto nel mockup dell'editor",
        tipo: "immagine",
        max: 300,
        variabileCss: "--foto-campagna",
      },
    ],
  },
  {
    id: "benefits",
    etichetta: "I quattro vantaggi",
    descrizione: "La striscia con le quattro icone subito sotto l'apertura.",
    campi: [
      { chiave: "benefits.1.title", etichetta: "1 · Titolo", tipo: "testo", max: 60 },
      { chiave: "benefits.1.body", etichetta: "1 · Testo", tipo: "testo", max: 140 },
      { chiave: "benefits.2.title", etichetta: "2 · Titolo", tipo: "testo", max: 60 },
      { chiave: "benefits.2.body", etichetta: "2 · Testo", tipo: "testo", max: 140 },
      { chiave: "benefits.3.title", etichetta: "3 · Titolo", tipo: "testo", max: 60 },
      { chiave: "benefits.3.body", etichetta: "3 · Testo", tipo: "testo", max: 140 },
      { chiave: "benefits.4.title", etichetta: "4 · Titolo", tipo: "testo", max: 60 },
      { chiave: "benefits.4.body", etichetta: "4 · Testo", tipo: "testo", max: 140 },
    ],
  },
  {
    id: "gratis",
    etichetta: "Le tre funzioni gratuite",
    descrizione:
      "Le tre schede di ciò che altrove si paga. È la sezione che regge la promessa della home.",
    campi: [
      { chiave: "gratis.eyebrow", etichetta: "Occhiello", tipo: "testo", max: 80 },
      { chiave: "gratis.title", etichetta: "Titolo", tipo: "paragrafo", max: 200 },
      { chiave: "gratis.lead", etichetta: "Frase sotto il titolo", tipo: "paragrafo", max: 300 },
      { chiave: "gratis.1.title", etichetta: "Scheda 1 · Titolo", tipo: "testo", max: 60 },
      { chiave: "gratis.1.body", etichetta: "Scheda 1 · Testo", tipo: "paragrafo", max: 400 },
      // La prima scheda è tutta un collegamento: non ha un'etichetta propria,
      // quindi si cambia solo dove porta.
      { chiave: "gratis.1.link", etichetta: "Scheda 1 · Destinazione", tipo: "destinazione", max: 200 },
      { chiave: "gratis.2.title", etichetta: "Scheda 2 · Titolo", tipo: "testo", max: 60 },
      { chiave: "gratis.2.body", etichetta: "Scheda 2 · Testo", tipo: "paragrafo", max: 400 },
      { chiave: "gratis.3.title", etichetta: "Scheda 3 · Titolo", tipo: "testo", max: 60 },
      { chiave: "gratis.3.body", etichetta: "Scheda 3 · Testo", tipo: "paragrafo", max: 400 },
    ],
  },
  {
    id: "how",
    etichetta: "Come funziona",
    descrizione: "La sezione a due colonne con i tre punti e il mockup a destra.",
    campi: [
      { chiave: "how.eyebrow", etichetta: "Occhiello", tipo: "testo", max: 80 },
      { chiave: "how.title", etichetta: "Titolo", tipo: "paragrafo", max: 200 },
      { chiave: "how.lead", etichetta: "Frase sotto il titolo", tipo: "paragrafo", max: 400 },
      { chiave: "how.1.title", etichetta: "Punto 1 · Titolo", tipo: "testo", max: 80 },
      { chiave: "how.1.body", etichetta: "Punto 1 · Testo", tipo: "testo", max: 160 },
      { chiave: "how.2.title", etichetta: "Punto 2 · Titolo", tipo: "testo", max: 80 },
      { chiave: "how.2.body", etichetta: "Punto 2 · Testo", tipo: "testo", max: 160 },
      { chiave: "how.3.title", etichetta: "Punto 3 · Titolo", tipo: "testo", max: 80 },
      { chiave: "how.3.body", etichetta: "Punto 3 · Testo", tipo: "testo", max: 160 },
      { chiave: "how.foto", etichetta: "Immagine al posto del mockup", tipo: "immagine", max: 300 },
    ],
  },
  {
    id: "template",
    etichetta: "I modelli",
    descrizione:
      "La griglia dei modelli veri. I modelli arrivano dal database: qui si cambiano solo i testi attorno.",
    campi: [
      { chiave: "template.eyebrow", etichetta: "Occhiello", tipo: "testo", max: 80 },
      { chiave: "template.cta", etichetta: "Pulsante «vedi tutti»", tipo: "azione", max: 60 },
    ],
  },
  {
    id: "prezzi",
    etichetta: "Invito alla beta",
    descrizione:
      "Il riquadro viola con l'invito. ⚠️ Durante la beta non si vende niente: qui non vanno cifre.",
    campi: [
      { chiave: "prezzi.eyebrow", etichetta: "Occhiello", tipo: "testo", max: 80 },
      { chiave: "prezzi.title", etichetta: "Titolo", tipo: "paragrafo", max: 200 },
      { chiave: "prezzi.lead", etichetta: "Testo", tipo: "paragrafo", max: 400 },
      { chiave: "prezzi.cta", etichetta: "Pulsante", tipo: "azione", max: 60 },
    ],
  },
  {
    id: "close",
    etichetta: "Chiusura",
    descrizione: "L'ultimo invito, in fondo alla pagina.",
    campi: [
      { chiave: "close.pill", etichetta: "Pillola", tipo: "testo", max: 60 },
      { chiave: "close.title", etichetta: "Titolo", tipo: "paragrafo", max: 200 },
      { chiave: "close.lead", etichetta: "Testo", tipo: "paragrafo", max: 300 },
      { chiave: "close.cta", etichetta: "Pulsante", tipo: "azione", max: 60 },
    ],
  },
];

/** L'ordine predefinito: quello del documento. */
export const ORDINE_PREDEFINITO = SEZIONI_HOME.map((sezione) => sezione.id);

export const SEZIONE_PER_ID = new Map(
  SEZIONI_HOME.map((sezione) => [sezione.id, sezione]),
);

export const CAMPO_PER_CHIAVE = new Map(
  SEZIONI_HOME.flatMap((sezione) =>
    sezione.campi.map((campo) => [campo.chiave, { sezione, campo }] as const),
  ),
);

export const TUTTE_LE_CHIAVI = [...CAMPO_PER_CHIAVE.keys()];

// ── IL CATALOGO DELLE IMMAGINI ───────────────────────────────────────────────
//
// «Asset selezionabili» vuol dire **scelti da un elenco**, non un indirizzo
// digitato a mano. È una differenza di sicurezza, non di comodità: un campo
// libero accetta `https://qualsiasi-cosa/…`, e un'immagine ospitata altrove su
// una nostra pagina pubblica è un segnalatore di visite verso terzi che
// nessuno ha autorizzato — oltre a diventare un buco il giorno in cui quel
// dominio cambia padrone.
//
// L'elenco vero lo costruisce il server leggendo `public/` (vedi
// `lib/server/home-asset.ts`): qui sta solo la regola su **dove** può stare
// un'immagine ammessa.

/**
 * Una voce del catalogo, come la vede il pannello.
 *
 * ⚠️ **Il tipo sta qui, nel modulo puro, e la funzione che lo riempie sta nel
 * server.** Non è pignoleria: il pannello è `use client`, e un tipo dichiarato
 * dentro `lib/server/` lo costringe a puntare là per leggerne la forma — un
 * `import type` oggi, un import vero il giorno in cui a qualcuno serve una
 * costante dello stesso file, e drizzle finisce nel pacchetto del browser.
 * `tests/pagine-collegate.test.ts` sorveglia proprio quel confine.
 */
export interface AssetHome {
  /** Il percorso pubblico, es. `/templates/mega-sale.png`. */
  file: string;
  /** Come si chiama nel pannello. */
  etichetta: string;
  /** Quanto pesa, in kilobyte: si sceglie sapendo che cosa si carica addosso. */
  kb: number;
}

export const CARTELLE_IMMAGINI_AMMESSE = ["/templates/", "/stickers/"] as const;

/** I file singoli ammessi fuori da quelle cartelle. */
export const IMMAGINI_AMMESSE_SINGOLE = [
  "/hero-campaign.png",
  "/og.png",
  "/bg.jpg",
] as const;

/**
 * Un'immagine è ammessa solo se è **nostra** e sta dove diciamo noi.
 * Non basta che cominci con `/`: `/api/…` o `/admin/…` non sono immagini, e
 * `//evil.example` comincia con `/` pur essendo un altro sito.
 */
export const immagineAmmessa = (valore: unknown): string | undefined => {
  const grezzo = String(valore ?? "").trim();
  if (!grezzo || grezzo.length > 300) return undefined;
  if (!grezzo.startsWith("/") || grezzo.startsWith("//")) return undefined;
  if (grezzo.includes("..") || grezzo.includes("\\")) return undefined;
  // niente stringa di richiesta né frammento: un'immagine è un file
  if (/[?#<>"']/.test(grezzo)) return undefined;
  if ((IMMAGINI_AMMESSE_SINGOLE as readonly string[]).includes(grezzo)) return grezzo;
  return CARTELLE_IMMAGINI_AMMESSE.some((cartella) => grezzo.startsWith(cartella))
    ? grezzo
    : undefined;
};

// ── I VALORI SALVATI ─────────────────────────────────────────────────────────

/** Una riga del titolo grande: il testo e se va evidenziata. */
export interface RigaTitolo {
  testo: string;
  evidenzia: boolean;
}

/** Il valore di un campo di testo. Le `righe` valgono solo per il tipo omonimo. */
export type ValoreTesto = string | RigaTitolo[];

export interface SezioniHome {
  /**
   * Riscritture dei testi, **per lingua**. Chiave esterna: il codice della
   * home (`it_it`, `ja_jp`, …). Chiave interna: la chiave del campo.
   * Una lingua assente significa «usa il testo predefinito di quella lingua»,
   * non «usa l'italiano».
   */
  testi: Record<string, Record<string, ValoreTesto>>;
  /** Destinazioni dei pulsanti: non dipendono dalla lingua. */
  azioni: Record<string, string>;
  /** Immagini scelte dal catalogo: non dipendono dalla lingua. */
  immagini: Record<string, string>;
  /** L'ordine delle sezioni. Vuoto = l'ordine predefinito. */
  ordine: string[];
  /** Le sezioni nascoste. Nascondere non cancella: il testo resta. */
  nascoste: string[];
}

export const SEZIONI_HOME_VUOTE: SezioniHome = {
  testi: {},
  azioni: {},
  immagini: {},
  ordine: [],
  nascoste: [],
};

/** Vero se non c'è niente da applicare: la home resta esattamente com'era. */
export const sezioniHomeVuote = (valore: SezioniHome | null | undefined): boolean =>
  !valore ||
  (Object.values(valore.testi).every(
    (perLingua) => Object.keys(perLingua ?? {}).length === 0,
  ) &&
    Object.keys(valore.azioni).length === 0 &&
    Object.keys(valore.immagini).length === 0 &&
    valore.ordine.length === 0 &&
    valore.nascoste.length === 0);

// ── RIPULITURA ───────────────────────────────────────────────────────────────
//
// Non lancia mai. Qualunque schifezza arrivi dal pannello o dal database viene
// ridotta a ciò che si sa rendere; il resto sparisce. Una riscrittura
// illeggibile deve valere «nessuna riscrittura» — cioè la home di sempre — mai
// una pagina rotta.

/** Via i caratteri di controllo, gli spazi doppi e la lunghezza di troppo. */
const testoSemplice = (valore: unknown, max: number): string =>
  String(valore ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

const MAX_RIGHE_TITOLO = 6;

const righeTitolo = (valore: unknown, max: number): RigaTitolo[] => {
  if (!Array.isArray(valore)) return [];
  return valore
    .slice(0, MAX_RIGHE_TITOLO)
    .map((riga) => ({
      testo: testoSemplice((riga as RigaTitolo)?.testo, max),
      evidenzia: (riga as RigaTitolo)?.evidenzia === true,
    }))
    .filter((riga) => riga.testo.length > 0);
};

/**
 * Destinazione ammessa per un pulsante: **solo percorsi interni**, come per i
 * blocchi. Un `javascript:` in un href è esecuzione di codice, e un indirizzo
 * esterno scelto dal pannello è phishing ospitato sulle nostre pagine.
 * Le àncore (`#gratis`) sono ammesse: due voci di menu della home le usano.
 */
export const destinazioneAmmessa = (valore: unknown): string | undefined => {
  const grezzo = testoSemplice(valore, 200);
  if (!grezzo) return undefined;
  if (grezzo.startsWith("#")) return /^#[\w-]+$/.test(grezzo) ? grezzo : undefined;
  if (!grezzo.startsWith("/") || grezzo.startsWith("//")) return undefined;
  if (/["'<>]/.test(grezzo)) return undefined;
  return grezzo;
};

/**
 * L'ordine vero, a partire da quello salvato. Totale e deterministico: si
 * tengono le sezioni note e non ripetute nell'ordine chiesto, poi si
 * aggiungono quelle che il salvataggio non nomina, nel loro ordine
 * predefinito. Così un contenuto vecchio — salvato quando una sezione non
 * esisteva ancora — non la fa sparire dalla pagina.
 */
export const risolviOrdine = (salvato: readonly string[] | undefined): string[] => {
  const viste = new Set<string>();
  const ordine: string[] = [];
  for (const id of salvato ?? []) {
    if (SEZIONE_PER_ID.has(id) && !viste.has(id)) {
      viste.add(id);
      ordine.push(id);
    }
  }
  for (const id of ORDINE_PREDEFINITO) {
    if (!viste.has(id)) ordine.push(id);
  }
  return ordine;
};

/**
 * Le sezioni da rendere, nell'ordine.
 *
 * ⚠️ **Se nascondendo si arriva a zero, la visibilità viene ignorata.** La
 * homepage non deve MAI dipendere da questa tabella per esistere — è la stessa
 * regola di `page-content-store.ts` — e una home vuota è un guasto pubblico,
 * non una scelta editoriale. Il pannello lo dice prima di salvare, ma la
 * decisione vera si prende qui, dove non la può aggirare nessuno.
 */
export const sezioniVisibili = (valore: SezioniHome | null | undefined): string[] => {
  const ordine = risolviOrdine(valore?.ordine);
  const nascoste = new Set(
    (valore?.nascoste ?? []).filter((id) => SEZIONE_PER_ID.has(id)),
  );
  const visibili = ordine.filter((id) => !nascoste.has(id));
  return visibili.length ? visibili : ordine;
};

export const ripulisciSezioniHome = (grezzo: unknown): SezioniHome => {
  const valore = (grezzo ?? {}) as Partial<SezioniHome>;

  const testi: Record<string, Record<string, ValoreTesto>> = {};
  const testiGrezzi = (valore.testi ?? {}) as Record<string, unknown>;
  for (const [lingua, perLingua] of Object.entries(testiGrezzi)) {
    // Una lingua che non esiste non si conserva: sarebbe un testo che non
    // vedrà mai nessuno, e nel pannello sembrerebbe salvato.
    if (!isLandingLocale(lingua)) continue;
    if (!perLingua || typeof perLingua !== "object") continue;
    const puliti: Record<string, ValoreTesto> = {};
    for (const [chiave, valoreCampo] of Object.entries(
      perLingua as Record<string, unknown>,
    )) {
      const definizione = CAMPO_PER_CHIAVE.get(chiave);
      if (!definizione) continue;
      const { campo } = definizione;
      // Le immagini e le destinazioni non dipendono dalla lingua: stanno nei
      // loro elenchi. Conservarle qui vorrebbe dire tenerle in 37 copie e
      // lasciar credere al pannello di averle salvate.
      if (campo.tipo === "immagine" || campo.tipo === "destinazione") continue;
      if (campo.tipo === "righe") {
        const righe = righeTitolo(valoreCampo, campo.max);
        if (righe.length) puliti[chiave] = righe;
        continue;
      }
      // per `azione` questo è l'ETICHETTA del pulsante; la destinazione sta
      // in `azioni`, perché non dipende dalla lingua
      const testo = testoSemplice(valoreCampo, campo.max);
      if (testo) puliti[chiave] = testo;
    }
    if (Object.keys(puliti).length) testi[lingua] = puliti;
  }

  const azioni: Record<string, string> = {};
  for (const [chiave, valoreCampo] of Object.entries(
    (valore.azioni ?? {}) as Record<string, unknown>,
  )) {
    const tipo = CAMPO_PER_CHIAVE.get(chiave)?.campo.tipo;
    if (tipo !== "azione" && tipo !== "destinazione") continue;
    const href = destinazioneAmmessa(valoreCampo);
    if (href) azioni[chiave] = href;
  }

  const immagini: Record<string, string> = {};
  for (const [chiave, valoreCampo] of Object.entries(
    (valore.immagini ?? {}) as Record<string, unknown>,
  )) {
    if (CAMPO_PER_CHIAVE.get(chiave)?.campo.tipo !== "immagine") continue;
    const file = immagineAmmessa(valoreCampo);
    if (file) immagini[chiave] = file;
  }

  const ordineGrezzo = Array.isArray(valore.ordine) ? valore.ordine : [];
  const ordine = ordineGrezzo
    .filter((id): id is string => typeof id === "string" && SEZIONE_PER_ID.has(id))
    .filter((id, indice, tutti) => tutti.indexOf(id) === indice);

  const nascosteGrezze = Array.isArray(valore.nascoste) ? valore.nascoste : [];
  const nascoste = nascosteGrezze
    .filter((id): id is string => typeof id === "string" && SEZIONE_PER_ID.has(id))
    .filter((id, indice, tutti) => tutti.indexOf(id) === indice);

  return { testi, azioni, immagini, ordine, nascoste };
};

/**
 * La lingua su cui lavora il pannello quando non ne è stata scelta una.
 * ⚠️ Non è l'italiano: è la lingua predefinita delle home
 * (`landing-locales.ts`), cioè quella che vede chi apre www.immaginia.com
 * senza dire da dove arriva. Il pannello è in italiano; la home no.
 */
export const LINGUA_PANNELLO_PREDEFINITA = DEFAULT_LANDING_LOCALE;

// ── LA MIGRAZIONE DALLE VECCHIE RISCRITTURE ──────────────────────────────────

/**
 * Porta le riscritture del 26/7 (`{heading, body}` per cinque sezioni) dentro
 * il modello nuovo.
 *
 * ⚠️ **La copia va in TUTTE le lingue, ed è voluto.** Quelle riscritture
 * venivano applicate dopo la traduzione, quindi finivano su **tutte** le home:
 * chi aveva scritto un titolo in italiano lo stava già mostrando anche in
 * giapponese. Metterlo solo sull'italiano sarebbe più corretto — e cambierebbe
 * ciò che vedono i visitatori il giorno del rilascio, che è esattamente quello
 * che questa migrazione non deve fare. Si copia lingua per lingua, così il
 * comportamento resta identico e nel pannello si **vede** — una riga italiana
 * dentro la scheda «giapponese» — e si corregge quando si vuole.
 */
export const migraRiscrittureVecchie = (
  vecchie: Record<string, { heading?: string; body?: string }> | undefined,
  lingue: readonly string[],
): SezioniHome => {
  const nuove: SezioniHome = {
    testi: {},
    azioni: {},
    immagini: {},
    ordine: [],
    nascoste: [],
  };
  if (!vecchie) return nuove;

  // Le cinque sezioni del 26/7 e il campo del modello nuovo che le riceve.
  const CORRISPONDENZE: Record<string, { titolo: string; testo: string }> = {
    hero: { titolo: "hero.title", testo: "hero.lead" },
    gratis: { titolo: "gratis.title", testo: "gratis.lead" },
    how: { titolo: "how.title", testo: "how.lead" },
    prezzi: { titolo: "prezzi.title", testo: "prezzi.lead" },
    close: { titolo: "close.title", testo: "close.lead" },
  };

  for (const lingua of lingue) {
    const perLingua: Record<string, ValoreTesto> = {};
    for (const [sezione, campi] of Object.entries(CORRISPONDENZE)) {
      const vecchia = vecchie[sezione];
      if (!vecchia) continue;
      const titolo = String(vecchia.heading ?? "").trim();
      const testo = String(vecchia.body ?? "").trim();
      // ⚠️ `hero.title` è di tipo `righe`: un titolo che prima era una frase
      // unica diventa **una riga sola**, senza evidenza. È il modo di non
      // inventare dove andava l'a capo.
      if (titolo) {
        perLingua[campi.titolo] =
          campi.titolo === "hero.title"
            ? [{ testo: titolo, evidenzia: false }]
            : titolo;
      }
      if (testo) perLingua[campi.testo] = testo;
    }
    if (Object.keys(perLingua).length) nuove.testi[lingua] = perLingua;
  }
  return ripulisciSezioniHome(nuove);
};
