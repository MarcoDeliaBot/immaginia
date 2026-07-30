// ─────────────────────────────────────────────────────────────────────────────
// I FILTRI DELLA BACHECA (30/7 — punto 4 della lista di Marco).
//
// ── PERCHÉ SERVONO DAVVERO ──
// Una bacheca utile diventa piena, e una bacheca piena smette di rispondere
// alla domanda per cui la si guarda: «cosa tocca a me, adesso?». Su venti
// schede la risposta si trova leggendole tutte — cioè non trovandola.
//
// ── PERCHÉ IL FILTRO NON TOGLIE LE COLONNE ──
// Nascondere una colonna diventata vuota sembra ordinato e non lo è: la
// bacheca cambia forma sotto le mani, e chi filtra perde il riferimento di
// dov'era. Le colonne restano tutte, e quella vuota lo dice.
//
// ── E PERCHÉ NON SI SALVA ──
// Un filtro attivo è uno stato pericoloso: se sopravvive alla chiusura, il
// giorno dopo si riapre la bacheca, si vedono tre schede su venti, e si pensa
// che le altre siano sparite. Vive finché sei lì, e la barra dice sempre
// quante ne sta nascondendo.
// ─────────────────────────────────────────────────────────────────────────────

import { leggiEtichette, statoScadenza } from "./board-card";

export interface FiltroBacheca {
  /** Testo cercato nel titolo e nella descrizione. */
  testo: string;
  /** Etichette: una scheda passa se ne ha **almeno una** fra queste. */
  etichette: string[];
  /** Solo le schede assegnate a queste persone. */
  persone: string[];
  /** `true` = solo quelle in scadenza o scadute. */
  soloScadenza: boolean;
  /** `true` = nascondi le completate. */
  nascondiFatte: boolean;
}

export const FILTRO_VUOTO: FiltroBacheca = {
  testo: "",
  etichette: [],
  persone: [],
  soloScadenza: false,
  nascondiFatte: false,
};

/** `true` se il filtro non nasconde niente: serve a non disegnare la barra. */
export const filtroSpento = (f: FiltroBacheca): boolean =>
  !f.testo.trim() &&
  f.etichette.length === 0 &&
  f.persone.length === 0 &&
  !f.soloScadenza &&
  !f.nascondiFatte;

export interface CartaFiltrabile {
  titolo: string;
  descrizione?: string;
  etichette?: string;
  assegnati?: string;
  scadenza?: string | null;
  completata?: boolean;
}

/**
 * Una scheda passa il filtro?
 *
 * I criteri sono in **AND** fra loro e in **OR** dentro ciascuno: «etichetta
 * rossa O gialla, E assegnata ad Anna». È l'unica combinazione che si comporta
 * come la gente si aspetta — mettere in AND anche le etichette darebbe quasi
 * sempre zero risultati, e nessuno capirebbe perché.
 */
export const passaFiltro = (
  carta: CartaFiltrabile,
  f: FiltroBacheca,
  adesso: number,
): boolean => {
  if (f.nascondiFatte && carta.completata) return false;

  const cerca = f.testo.trim().toLowerCase();
  if (cerca) {
    // Si cerca anche nella DESCRIZIONE: il titolo di una scheda-progetto è il
    // nome del file, e quello che uno ricorda è spesso quello che ha scritto
    // dentro.
    const dentro = `${carta.titolo} ${carta.descrizione ?? ""}`.toLowerCase();
    if (!dentro.includes(cerca)) return false;
  }

  if (f.etichette.length) {
    const sue = leggiEtichette(carta.etichette);
    if (!f.etichette.some((e) => sue.includes(e))) return false;
  }

  if (f.persone.length) {
    const suoi = (carta.assegnati ?? "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
    if (!f.persone.some((p) => suoi.includes(p))) return false;
  }

  if (f.soloScadenza) {
    const stato = statoScadenza(
      carta.scadenza ? new Date(carta.scadenza) : null,
      !!carta.completata,
      adesso,
    );
    // «In scadenza» vuol dire che c'è qualcosa da fare **presto**: una data
    // fra tre settimane non è un'urgenza, e includerla renderebbe il filtro
    // uguale a «ha una data», che non serve a niente.
    if (stato !== "scaduta" && stato !== "oggi" && stato !== "vicina") return false;
  }

  return true;
};

/** Accende o spegne una voce in un elenco di filtro. */
export const commutaVoce = (attuali: string[], id: string): string[] =>
  attuali.includes(id) ? attuali.filter((x) => x !== id) : [...attuali, id];

/**
 * Quante schede il filtro sta nascondendo.
 *
 * Si mostra sempre, anche quando è zero non si mostra affatto: un numero
 * visibile è ciò che impedisce di dimenticarsi il filtro acceso e concludere
 * che il lavoro è sparito.
 */
export const quanteNascoste = (
  carte: CartaFiltrabile[],
  f: FiltroBacheca,
  adesso: number,
): number => carte.length - carte.filter((c) => passaFiltro(c, f, adesso)).length;
