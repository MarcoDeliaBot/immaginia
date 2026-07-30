// ─────────────────────────────────────────────────────────────────────────────
// LA PRESENTAZIONE NASCE COL TUO BRAND (30/7).
//
// ── COSA MANCAVA DAVVERO, E UNA MIA IMPRECISIONE DA CORREGGERE ──
// Avevo scritto a Marco che dell'AI per le presentazioni «manca il passo dalla
// scaletta alle diapositive impaginate». **Non era vero**: `buildDeck` le
// impagina dal 17/7, con tanto di formato, colonne e grafici. Quello che
// mancava è più preciso: il deck nasce con una **tavolozza inventata dall'AI**,
// e chi ha un Brand Kit si ritrova una presentazione coi colori di nessuno.
//
// ── PERCHÉ NON SI RIUSA `applicaBrand` ──
// Quella lavora sul JSON di Fabric a disegno già fatto: cerca i colori usati e
// li sostituisce. Qui si arriva **prima** — la tavolozza è ancora un oggetto di
// sei valori — e sostituirla alla fonte è più preciso e più economico: il deck
// nasce giusto invece di nascere sbagliato e venire corretto.
//
// ── I SEI RUOLI NON SONO SEI COLORI QUALSIASI ──
// `bg` e `text` devono restare leggibili l'uno sull'altro, se no le
// diapositive diventano illeggibili in blocco. Quindi dal kit si prendono i
// colori **di accento** e si tiene il fondo del deck: è la stessa scelta della
// ricolorazione dei template — si sostituisce l'identità, non si distrugge la
// gerarchia che il progettista aveva pensato.
// ─────────────────────────────────────────────────────────────────────────────
import type { BrandKit } from "./brand-kit";

export interface TavolozzaDeck {
  bg: string;
  surface: string;
  primary: string;
  accent: string;
  text: string;
  muted: string;
}

/** `true` se il kit ha abbastanza per cambiare qualcosa. */
export const brandDeckApplicabile = (kit: BrandKit | null | undefined): boolean =>
  !!kit && ((kit.colori?.length ?? 0) > 0 || !!kit.fontTitoli || !!kit.fontTesto);

/**
 * La tavolozza del deck, col brand dentro.
 *
 * Il **primo** colore del kit diventa `primary` — è quello che l'occhio associa
 * al marchio, ed è anche quello che nel deck tinge titoli e barre. Il secondo,
 * se c'è, diventa `accent`. Fondo, testo e sfumature restano quelli del deck:
 * sono la leggibilità, non l'identità.
 */
export const tavolozzaColBrand = (
  tavolozza: TavolozzaDeck,
  kit: BrandKit | null | undefined,
): TavolozzaDeck => {
  const colori = (kit?.colori ?? []).filter((c) => typeof c === "string" && c.trim());
  if (!colori.length) return tavolozza;
  return {
    ...tavolozza,
    primary: colori[0],
    // Con un colore solo l'accento resta quello del deck: due elementi dello
    // stesso identico colore smettono di distinguersi, e la diapositiva perde
    // la gerarchia invece di guadagnare identità.
    accent: colori[1] ?? tavolozza.accent,
  };
};

/**
 * I caratteri del deck, col brand dentro.
 *
 * Se il kit ne dichiara uno solo, l'altro **non** si tocca: mettere lo stesso
 * carattere su titoli e corpo è una scelta tipografica legittima, ma non è
 * quella che ha fatto chi ha compilato metà del kit.
 */
export const caratteriColBrand = (
  caratteri: { head: string; body: string },
  kit: BrandKit | null | undefined,
): { head: string; body: string } => ({
  head: kit?.fontTitoli?.trim() || caratteri.head,
  body: kit?.fontTesto?.trim() || caratteri.body,
});

/** Quanti pezzi del deck il brand ha davvero cambiato. Zero = niente da dire. */
export const quantoCambia = (kit: BrandKit | null | undefined): number => {
  const colori = (kit?.colori ?? []).filter((c) => typeof c === "string" && c.trim());
  return (
    Math.min(colori.length, 2) +
    (kit?.fontTitoli?.trim() ? 1 : 0) +
    (kit?.fontTesto?.trim() ? 1 : 0)
  );
};
