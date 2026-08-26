// ─────────────────────────────────────────────────────────────────────────────
// VOCE 154 — I COLORI DELLA TABELLA (terza tranche).
//
// ── PERCHE' UN FILE A PARTE ──
// Il modello (`tables-modello.ts`) dice COM'E' FATTA la tabella; qui si dice
// come si VEDE. Sono due domande che cambiano per motivi diversi: un tema
// nuovo non deve poter rompere colspan e rowspan, e un'unione nuova non deve
// far ripensare i colori.
//
// ── ⚠️ IL CONTRASTO SI CALCOLA, NON SI SPERA ──
// Un tema di tabella è testo su fondo pieno: se il rapporto scende sotto 4,5:1
// la tabella resta bellissima e illeggibile, e nessun errore lo dice. I temi
// qui sotto sono misurati (`tests/tabelle-stili.test.ts` li ripassa tutti, con
// il controllo positivo bianco-su-nero = 21,00 e #767676-su-bianco = 4,54), e
// lo stesso conto decide da solo il colore del testo quando i colori arrivano
// dal Brand Kit di qualcun altro — che è l'unico caso in cui non possiamo
// sceglierli noi.
//
// Nessuna dipendenza nuova, nessun catalogo di terze parti: sei terne di
// colori scritte a mano. La direzione di Marco del 17/8 — «di yft-design si
// prendono gli algoritmi, non i template» — vale qui in pieno.
// ─────────────────────────────────────────────────────────────────────────────

import type { StileTabella } from "@/features/editor/tables-modello";

/**
 * Come si comportavano le tabelle prima che gli stili esistessero. È il
 * valore di `stile` quando la proprietà manca: una tabella salvata in agosto
 * si riapre identica, senza migrazioni.
 */
// ⚠️ IL BORDO E' PIU' SCURO DI QUELLO DELLA SECONDA TRANCHE (#E7E2F3 → #C4B5E8),
// e non e' un gusto: misurato, il vecchio dava **1,27:1** sul fondo bianco —
// una griglia che sullo schermo di chiunque non abbia una vista perfetta
// semplicemente non c'e', e senza griglia una tabella torna un elenco. Il nuovo
// da' 1,89:1 e resta una linea sottile, non un reticolo. Il cambio si vede
// anche sulle tabelle gia' inserite, perche' `stile` assente vale questo: e'
// voluto, ed e' la ragione per cui e' scritto qui e non in un tema nuovo.
export const STILE_PREDEFINITO: StileTabella = {
  intestazioneSfondo: "#7C3AED",
  intestazioneTesto: "#FFFFFF",
  cellaSfondo: "#FFFFFF",
  cellaAlterna: "#F6F4FB",
  cellaTesto: "#1A1533",
  bordo: "#C4B5E8",
  zebra: true,
  bordi: "tutti",
};

export interface TemaTabella {
  readonly id: string;
  /** La chiave i18n del nome mostrato: il nome di un tema è testo d'interfaccia. */
  readonly nomeChiave: string;
  readonly stile: StileTabella;
}

/** I temi pronti. Sei, perché sette sarebbero una lista da scorrere. */
export const TEMI_TABELLA: readonly TemaTabella[] = [
  { id: "viola", nomeChiave: "table.tema.viola", stile: STILE_PREDEFINITO },
  {
    id: "ardesia",
    nomeChiave: "table.tema.ardesia",
    stile: {
      intestazioneSfondo: "#1F2937",
      intestazioneTesto: "#FFFFFF",
      cellaSfondo: "#FFFFFF",
      cellaAlterna: "#F3F4F6",
      cellaTesto: "#111827",
      bordo: "#9CA3AF",
      zebra: true,
      bordi: "tutti",
    },
  },
  {
    id: "smeraldo",
    nomeChiave: "table.tema.smeraldo",
    stile: {
      intestazioneSfondo: "#0F766E",
      intestazioneTesto: "#FFFFFF",
      cellaSfondo: "#FFFFFF",
      cellaAlterna: "#ECFDF5",
      cellaTesto: "#0F172A",
      bordo: "#5EAD92",
      zebra: true,
      bordi: "tutti",
    },
  },
  {
    id: "ambra",
    nomeChiave: "table.tema.ambra",
    stile: {
      intestazioneSfondo: "#B45309",
      intestazioneTesto: "#FFFFFF",
      cellaSfondo: "#FFFFFF",
      cellaAlterna: "#FFFBEB",
      cellaTesto: "#1C1917",
      bordo: "#D8B44A",
      zebra: true,
      bordi: "tutti",
    },
  },
  {
    // Senza fondo sull'intestazione: solo la riga sotto. È il taglio da
    // rapporto stampato, e su carta è quello che si legge meglio.
    id: "minimo",
    nomeChiave: "table.tema.minimo",
    stile: {
      intestazioneSfondo: "#FFFFFF",
      intestazioneTesto: "#0F172A",
      cellaSfondo: "#FFFFFF",
      cellaAlterna: "#F8FAFC",
      cellaTesto: "#0F172A",
      bordo: "#64748B",
      zebra: false,
      bordi: "orizzontali",
    },
  },
  {
    id: "notte",
    nomeChiave: "table.tema.notte",
    stile: {
      intestazioneSfondo: "#0F172A",
      intestazioneTesto: "#FFFFFF",
      cellaSfondo: "#1E293B",
      cellaAlterna: "#273449",
      cellaTesto: "#F8FAFC",
      bordo: "#64748B",
      zebra: true,
      bordi: "tutti",
    },
  },
];

export const temaTabella = (id: string): TemaTabella | undefined =>
  TEMI_TABELLA.find((tema) => tema.id === id);

// ── Il conto del contrasto (WCAG 2.1), sulle sole terne esadecimali ─────────
// Non passa da `getComputedStyle`: qui i colori sono già numeri nostri, e la
// trappola dell'8/8 — leggere `oklch(...)` come se fosse RGB e ottenere numeri
// inventati — non può nemmeno presentarsi.

const canale = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** `#RGB` e `#RRGGBB`; qualunque altra cosa vale nero, che è il caso prudente. */
export const rgbDaHex = (hex: string): [number, number, number] => {
  const pulito = hex.trim().replace("#", "");
  const esteso =
    pulito.length === 3
      ? pulito
          .split("")
          .map((c) => c + c)
          .join("")
      : pulito;
  if (!/^[0-9a-fA-F]{6}$/.test(esteso)) return [0, 0, 0];
  return [
    parseInt(esteso.slice(0, 2), 16),
    parseInt(esteso.slice(2, 4), 16),
    parseInt(esteso.slice(4, 6), 16),
  ];
};

export const luminanza = (hex: string): number => {
  const [r, g, b] = rgbDaHex(hex);
  return 0.2126 * canale(r / 255) + 0.7152 * canale(g / 255) + 0.0722 * canale(b / 255);
};

/** Il rapporto di contrasto fra due colori: 21 è bianco su nero, 1 è invisibile. */
export const contrasto = (a: string, b: string): number => {
  const la = luminanza(a);
  const lb = luminanza(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

/**
 * Il testo che si legge SOPRA un fondo qualunque: bianco o quasi-nero, quello
 * dei due che stacca di più. Serve al Brand Kit, dove il fondo lo sceglie il
 * cliente e può essere giallo canarino o blu notte.
 */
export const testoLeggibileSu = (fondo: string): string =>
  contrasto("#FFFFFF", fondo) >= contrasto("#0F172A", fondo) ? "#FFFFFF" : "#0F172A";

/** Il colore schiarito verso il bianco: `quota` 0 = uguale, 1 = bianco. */
export const schiarisci = (hex: string, quota: number): string => {
  const [r, g, b] = rgbDaHex(hex);
  const misto = (c: number) => Math.round(c + (255 - c) * Math.min(Math.max(quota, 0), 1));
  return `#${[misto(r), misto(g), misto(b)]
    .map((c) => c.toString(16).padStart(2, "0").toUpperCase())
    .join("")}`;
};

/**
 * Lo stile costruito con i colori del Brand Kit del cliente.
 *
 * ⚠️ Il testo dell'intestazione NON è bianco per convenzione: si sceglie col
 * conto qui sopra. Un marchio giallo con la scritta bianca sarebbe una tabella
 * che il cliente non può leggere sul proprio materiale — e il difetto sarebbe
 * nostro, non suo.
 */
export const stileDaBrandKit = (colori: readonly string[]): StileTabella => {
  const primario = colori[0] ?? STILE_PREDEFINITO.intestazioneSfondo;
  return {
    intestazioneSfondo: primario,
    intestazioneTesto: testoLeggibileSu(primario),
    cellaSfondo: "#FFFFFF",
    cellaAlterna: schiarisci(colori[1] ?? primario, 0.92),
    cellaTesto: "#111827",
    bordo: schiarisci(primario, 0.75),
    zebra: true,
    bordi: "tutti",
  };
};
