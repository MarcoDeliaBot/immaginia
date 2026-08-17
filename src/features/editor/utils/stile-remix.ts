// ─────────────────────────────────────────────────────────────────────────────
// VOCE 149 — STYLE/REMIX: STILE RIUSABILE CON PROVENIENZA.
//
// Il confine: condividere e remixare sono PERMESSI SEPARATI e opt-in, non
// una spunta sola, e nessuno stile esce da un progetto privato senza un sì
// esplicito. Questo modulo è PURO: estrae da un progetto una definizione di
// stile (colori, tipografia, spaziature, trattamento immagini), la applica o
// la remixala in modo DETERMINISTICO, e conserva la catena di attribuzione:
// chi ha creato lo stile di partenza e chi l'ha rimediato, anello dopo
// anello. Nessun addestramento implicito: qui non si impara niente, si
// copiano scelte esplicite con il nome di chi le ha fatte.
// ─────────────────────────────────────────────────────────────────────────────

/** I permessi nascono SPENTI: condividere e remixare si accendono, non si spengono. */
export interface PermessiStile {
  /** Lo stile può essere applicato da altri sul proprio lavoro. */
  readonly condivisibile: boolean;
  /** Lo stile può essere modificato e ripubblicato come nuovo stile derivato. */
  readonly remixabile: boolean;
}

/** Un anello della catena: chi ha messo mano, e da quale progetto. */
export interface AnelloCatena {
  readonly autore: string;
  readonly daProgetto: string;
  readonly il: number;
}

export type LicenzaStile = "privato" | "remix" | "marketing";

export interface ProvenienzaStile {
  readonly autore: string;
  readonly progetto: string;
  readonly licenza: LicenzaStile;
  readonly catena: readonly AnelloCatena[];
}

export interface FonteStile {
  readonly famiglia: string;
  readonly dimensione: number;
  readonly peso: number;
}

export interface TrattamentoImmagini {
  readonly raggioAngoli: number;
  readonly spessoreBordo: number;
  readonly filtro: string;
}

/** La definizione di stile: quello che si può portare da un progetto all'altro. */
export interface StileProgetto {
  readonly palette: readonly string[];
  readonly tipografia: { readonly titolo: FonteStile; readonly corpo: FonteStile };
  readonly spaziature: { readonly unita: number; readonly ritmo: number };
  readonly trattamentoImmagini: TrattamentoImmagini;
  readonly provenienza: ProvenienzaStile;
  readonly permessi: PermessiStile;
}

/** Il progetto ridotto all'ossatura che serve qui: niente byte, niente privacy. */
export interface ProgettoLeggero {
  readonly sfondo: string;
  readonly oggetti: readonly OggettoLeggero[];
  /** La firma dello stile applicato, se questo progetto ne porta uno. */
  readonly stileApplicato?: StileProgetto;
}

export interface OggettoLeggero {
  readonly tipo: "titolo" | "sottotitolo" | "corpo" | "forma" | "immagine";
  readonly testo?: string;
  readonly fontFamily?: string;
  readonly fontSize?: number;
  readonly fontWeight?: number;
  readonly fill?: string;
  readonly raggio?: number;
  readonly bordo?: number;
  readonly filtro?: string;
  /** Le posizioni servono solo a MISURARE le spaziature: chi non le ha, salta. */
  readonly x?: number;
  readonly y?: number;
  readonly altezza?: number;
}

export const PERMESSI_CHIUSI: PermessiStile = { condivisibile: false, remixabile: false };

// ── L'estrazione: scelte misurate, non meditate ──────────────────────────────

function coloreNormalizzato(c: string | undefined): string | null {
  if (!c) return null;
  const t = c.trim().toLowerCase();
  return /^#[0-9a-f]{3,8}$/.test(t) ? t : null;
}

/**
 * La palette nell'ordine in cui il progetto la USA: il colore più frequente
 * primo, e a parità di frequenza l'ordine alfabetico — così l'estrazione
 * dalla stessa tela dà sempre la stessa lista.
 */
export function estraiPalette(progetto: ProgettoLeggero): string[] {
  const conteggi = new Map<string, number>();
  const sfondo = coloreNormalizzato(progetto.sfondo);
  if (sfondo) conteggi.set(sfondo, (conteggi.get(sfondo) ?? 0) + 1);
  for (const o of progetto.oggetti) {
    const c = coloreNormalizzato(o.fill);
    if (c) conteggi.set(c, (conteggi.get(c) ?? 0) + 1);
  }
  return [...conteggi.entries()]
    .sort((a, b) => (b[1] - a[1]) !== 0 ? b[1] - a[1] : a[0].localeCompare(b[0]))
    .map(([c]) => c);
}

function fontTitolo(oggetti: readonly OggettoLeggero[]): FonteStile {
  const testi = oggetti.filter((o) => o.tipo === "titolo" && o.fontSize !== undefined);
  const fonte = testi.length > 0
    ? testi.reduce((a, b) => (b.fontSize! > a.fontSize! ? b : a))
    : undefined;
  return {
    famiglia: fonte?.fontFamily ?? "Inter",
    dimensione: fonte?.fontSize ?? 42,
    peso: fonte?.fontWeight ?? 700,
  };
}

function fontCorpo(oggetti: readonly OggettoLeggero[]): FonteStile {
  // il corpo è il testo più frequente, non il più grande
  const conteggiFamiglie = new Map<string, number>();
  for (const o of oggetti) {
    if (o.tipo === "corpo" && o.fontFamily) {
      conteggiFamiglie.set(o.fontFamily, (conteggiFamiglie.get(o.fontFamily) ?? 0) + 1);
    }
  }
  const famiglia = [...conteggiFamiglie.entries()]
    .sort((a, b) => (b[1] - a[1]) !== 0 ? b[1] - a[1] : a[0].localeCompare(b[0]))[0]?.[0] ?? "Inter";
  const campioni = oggetti.filter((o) => o.tipo === "corpo" && o.fontFamily === famiglia && o.fontSize !== undefined);
  const dimensione = campioni.length > 0
    ? Math.round(campioni.reduce((s, o) => s + o.fontSize!, 0) / campioni.length)
    : 16;
  return { famiglia, dimensione, peso: 400 };
}

/**
 * Le spaziature si MISURANO dai vuoti fra gli oggetti, non si indovinano:
 * l'unità è il vuoto più piccolo che ricorre, il ritmo è il rapporto con il
 * più grande. Senza posizioni non si inventa niente: si dice il default.
 */
export function estraiSpaziature(
  oggetti: readonly { y: number; altezza: number }[],
): { unita: number; ritmo: number } {
  const ordinati = [...oggetti].sort((a, b) => a.y - b.y);
  const vuoti: number[] = [];
  for (let i = 1; i < ordinati.length; i++) {
    const vuoto = Math.round(ordinati[i]!.y - (ordinati[i - 1]!.y + ordinati[i - 1]!.altezza));
    if (vuoto >= 4) vuoti.push(vuoto);
  }
  if (vuoti.length === 0) return { unita: 16, ritmo: 2 };
  const unita = Math.min(...vuoti);
  const massimo = Math.max(...vuoti);
  return { unita, ritmo: Math.max(1, Math.round(massimo / Math.max(1, unita))) };
}

function trattamentoImmagini(oggetti: readonly OggettoLeggero[]): TrattamentoImmagini {
  const immagini = oggetti.filter((o) => o.tipo === "immagine");
  const media = (valori: number[], ripiego: number) =>
    valori.length === 0 ? ripiego : Math.round(valori.reduce((s, v) => s + v, 0) / valori.length);
  return {
    raggioAngoli: media(immagini.map((o) => o.raggio ?? 0).filter((v) => v > 0), 0),
    spessoreBordo: media(immagini.map((o) => o.bordo ?? 0).filter((v) => v > 0), 0),
    filtro: immagini[0]?.filtro ?? "nessuno",
  };
}

/**
 * Lo stile di un progetto, con la provenienza che parte da chi lo estrae.
 * I permessi nascono CHIUSI: il privato resta privato finché l'autore non
 * accende qualcosa.
 */
export function estraStile(progetto: ProgettoLeggero, autore: string, nomeProgetto: string): StileProgetto {
  const posizionati = progetto.oggetti.filter(
    (o): o is OggettoLeggero & { y: number; altezza: number } =>
      o.y !== undefined && o.altezza !== undefined,
  );
  return {
    palette: estraiPalette(progetto),
    tipografia: { titolo: fontTitolo(progetto.oggetti), corpo: fontCorpo(progetto.oggetti) },
    spaziature: estraiSpaziature(posizionati),
    trattamentoImmagini: trattamentoImmagini(progetto.oggetti),
    provenienza: {
      autore,
      progetto: nomeProgetto,
      licenza: "privato",
      catena: [{ autore, daProgetto: nomeProgetto, il: 0 }],
    },
    permessi: PERMESSI_CHIUSI,
  };
}

/** Accende i permessi: lo scegliuto dall'autore, mai il default. */
export function autorizza(stile: StileProgetto, permessi: PermessiStile): StileProgetto {
  return { ...stile, permessi };
}

// ── L'applicazione: mappature stabili, mai interpretazioni ──────────────────

function mappaColori(progetto: ProgettoLeggero, palette: readonly string[]): Map<string, string> {
  const propria = estraiPalette(progetto);
  const mappa = new Map<string, string>();
  for (let i = 0; i < propria.length && i < palette.length; i++) {
    mappa.set(propria[i]!, palette[i]!);
  }
  return mappa;
}

/**
 * Applica lo stile a un progetto. Il progetto di ARRIVO non viene toccato:
 * se ne torna uno nuovo, con la firma dello stile applicato dentro —
 * l'attribuzione viaggia con il lavoro, non in un registro lontano.
 *
 * Se chi applica non è l'autore dello stile serve il permesso di
 * condividere: un privato senza permessi non esce dal suo account.
 */
export function applicaStile(
  progetto: ProgettoLeggero,
  stile: StileProgetto,
  chiApplica: string,
): ProgettoLeggero {
  const stessoAutore = chiApplica === stile.provenienza.autore;
  if (!stessoAutore && !stile.permessi.condivisibile) {
    throw new Error("Lo stile non è condiviso: chi lo ha creato non ha dato il permesso.");
  }
  const colori = mappaColori(progetto, stile.palette);
  const oggetti = progetto.oggetti.map((o) => {
    const n: OggettoLeggero = { ...o };
    const fill = n.fill !== undefined ? coloreNormalizzato(n.fill) : null;
    if (fill && colori.has(fill)) n.fill = colori.get(fill);
    if (n.tipo === "titolo") {
      n.fontFamily = stile.tipografia.titolo.famiglia;
      n.fontSize = stile.tipografia.titolo.dimensione;
      n.fontWeight = stile.tipografia.titolo.peso;
    } else if (n.tipo === "corpo" || n.tipo === "sottotitolo") {
      n.fontFamily = stile.tipografia.corpo.famiglia;
      n.fontSize = stile.tipografia.corpo.dimensione;
      n.fontWeight = stile.tipografia.corpo.peso;
    } else if (n.tipo === "immagine") {
      n.raggio = stile.trattamentoImmagini.raggioAngoli;
      n.bordo = stile.trattamentoImmagini.spessoreBordo;
      n.filtro = stile.trattamentoImmagini.filtro;
    }
    return n;
  });
  const sfondoNorm = coloreNormalizzato(progetto.sfondo);
  const sfondo = (sfondoNorm && colori.get(sfondoNorm)) ?? stile.palette[0] ?? progetto.sfondo;
  return { ...progetto, sfondo, oggetti, stileApplicato: stile };
}

/**
 * Il remix: uno stile derivato, con il suo autore in fondo alla catena.
 * Serve il permesso DI REMIXARE — che è separato dal condividere, perché
 * chi pubblica un look non per questo regala il diritto di farlo diventare
 * un altro look con il proprio nome sopra.
 */
export function remixa(
  stile: StileProgetto,
  modifiche: Partial<Pick<StileProgetto, "palette" | "tipografia" | "trattamentoImmagini">>,
  chiRemixa: string,
  nomeDerivato: string,
): StileProgetto {
  const stessoAutore = chiRemixa === stile.provenienza.autore;
  if (!stessoAutore && !stile.permessi.remixabile) {
    throw new Error("Lo stile non è remixabile: serve il permesso separato di chi lo ha creato.");
  }
  const anello: AnelloCatena = {
    autore: chiRemixa,
    daProgetto: nomeDerivato,
    il: stile.provenienza.catena.length,
  };
  const derivate = {
    ...(modifiche.palette !== undefined ? { palette: modifiche.palette } : {}),
    ...(modifiche.tipografia !== undefined ? { tipografia: modifiche.tipografia } : {}),
    ...(modifiche.trattamentoImmagini !== undefined
      ? { trattamentoImmagini: modifiche.trattamentoImmagini }
      : {}),
  };
  return {
    ...stile,
    ...derivate,
    provenienza: {
      autore: chiRemixa,
      progetto: nomeDerivato,
      licenza: "remix",
      catena: [...stile.provenienza.catena, anello],
    },
  };
}

/** La licenza detta a parole cosa si può fare, perché si legge prima di cliccare. */
export function descriviLicenza(stile: StileProgetto): string {
  switch (stile.provenienza.licenza) {
    case "privato":
      return "Stile privato: resta nell'account di chi lo ha creato.";
    case "remix":
      return "Stile remixabile: si può derivare, con l'attribuzione che resta visibile.";
    case "marketing":
      return "Stile per materiali di marketing: uso commerciale consentito con attribuzione.";
  }
}
