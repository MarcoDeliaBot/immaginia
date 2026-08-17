// ─────────────────────────────────────────────────────────────────────────────
// LO STATO DELLA COMMUNITY, COME RIDUTTORE PURO (voce 125)
//
// ── PERCHE' NON VIVE DENTRO L'HOOK ──
// Due decisioni di questo stato sono esattamente quelle che un difetto rende
// invisibili, e nessuna delle due si prova guardando un componente:
//
// 1. «C'E' DELL'ALTRO?» LO DICE IL CURSORE DEL SERVER, MAI `items.length`.
//    Una pagina puo' essere vuota e avere un seguito: succede quando tutti gli
//    snapshot di una finestra sono illeggibili. Chi guarda la lunghezza
//    conclude «finito» e chiude la strada proprio dove bisogna proseguire.
//
// 2. UN PREFERITO OTTIMISTICO DEVE SAPER TORNARE INDIETRO PER INTERO. Rimettere
//    `favorited` senza rimettere il conteggio lascia sulla scheda un numero che
//    nessun server ha mai detto — e che resta li' finche' non si ricarica.
//
// Un riduttore esportato si esercita direttamente; un `useState` dentro un
// componente no, non senza una libreria che questo progetto non ha.
// ─────────────────────────────────────────────────────────────────────────────

import {
  PLANNER_COMMUNITY_LICENSES,
  PLANNER_COMMUNITY_LICENSE_DEFAULT,
  type PlannerCommunityLicense,
} from "./planner-community-terms";
import type { PlannerStylePublication } from "./planner-style-api";

export const PLANNER_COMMUNITY_DESCRIPTION_MAX = 280;

export type PlannerCommunityStatus = "idle" | "loading" | "more" | "ready" | "error";

export interface PlannerCommunityUiState {
  items: PlannerStylePublication[];
  query: string;
  /** Il cursore del server: l'unica autorita' su «c'e' dell'altro». */
  cursor: string | null;
  /** Quante schede illeggibili il server ha saltato per comporre la pagina. */
  skipped: number;
  status: PlannerCommunityStatus;
  error: string | null;
}

export const plannerCommunityInitialState: PlannerCommunityUiState = {
  items: [],
  query: "",
  cursor: null,
  skipped: 0,
  status: "idle",
  error: null,
};

/** ⚠️ Non guarda `items.length`, e non deve mai farlo. Vedi l'intestazione. */
export const plannerCommunityHasMore = (state: PlannerCommunityUiState): boolean =>
  state.cursor !== null;

export interface PlannerCommunityFavoriteSnapshot {
  publicationId: string;
  favorited: boolean;
  favoriteCount: number;
}

export type PlannerCommunityUiEvent =
  | { type: "search-start"; query: string }
  | { type: "more-start" }
  | {
      type: "page";
      append: boolean;
      query: string;
      items: PlannerStylePublication[];
      cursor: string | null;
      skipped: number;
    }
  | { type: "failed"; error: string }
  | { type: "favorite"; publicationId: string; favorited: boolean }
  | { type: "favorite-confirmed"; publicationId: string; favorited: boolean; favoriteCount: number }
  | { type: "favorite-rollback"; snapshot: PlannerCommunityFavoriteSnapshot };

/** Lo stato da rimettere se la scrittura fallisce: valore E conteggio. */
export const plannerCommunityFavoriteSnapshot = (
  state: PlannerCommunityUiState,
  publicationId: string,
): PlannerCommunityFavoriteSnapshot | null => {
  const scheda = state.items.find((item) => item.id === publicationId);
  return scheda
    ? { publicationId, favorited: scheda.favorited, favoriteCount: scheda.favoriteCount }
    : null;
};

const conScheda = (
  state: PlannerCommunityUiState,
  publicationId: string,
  cambia: (scheda: PlannerStylePublication) => PlannerStylePublication,
): PlannerCommunityUiState => {
  if (!state.items.some((item) => item.id === publicationId)) return state;
  return {
    ...state,
    items: state.items.map((item) => (item.id === publicationId ? cambia(item) : item)),
  };
};

export const plannerCommunityReducer = (
  state: PlannerCommunityUiState,
  event: PlannerCommunityUiEvent,
): PlannerCommunityUiState => {
  switch (event.type) {
    case "search-start":
      // Le schede della ricerca precedente sarebbero un risultato falso: si
      // azzerano insieme al cursore, che appartiene all'altra domanda.
      return { ...state, items: [], cursor: null, skipped: 0, query: event.query, status: "loading", error: null };
    case "more-start":
      return { ...state, status: "more", error: null };
    case "page":
      return {
        ...state,
        items: event.append ? [...state.items, ...event.items] : event.items,
        query: event.query,
        cursor: event.cursor,
        skipped: event.skipped,
        status: "ready",
        error: null,
      };
    case "failed":
      // ⚠️ L'elenco NON si svuota: «non lo so» e «non c'e' niente» sono due
      // frasi diverse, e il cursore resta dov'era o la strada si chiude.
      return { ...state, status: "error", error: event.error };
    case "favorite":
      return conScheda(state, event.publicationId, (scheda) => ({
        ...scheda,
        favorited: event.favorited,
        favoriteCount: Math.max(0, scheda.favoriteCount + (event.favorited ? 1 : -1)),
      }));
    case "favorite-confirmed":
      return conScheda(state, event.publicationId, (scheda) => ({
        ...scheda,
        favorited: event.favorited,
        favoriteCount: Math.max(0, event.favoriteCount),
      }));
    case "favorite-rollback":
      return conScheda(state, event.snapshot.publicationId, (scheda) => ({
        ...scheda,
        favorited: event.snapshot.favorited,
        favoriteCount: event.snapshot.favoriteCount,
      }));
    default:
      return state;
  }
};

// ── IL MODULO DI PUBBLICAZIONE ─────────────────────────────────────────────

export interface PlannerPublicationFormValues {
  description: string;
  license: string;
}

/**
 * ⚠️ Ripulisce gli spazi ai bordi e NIENT'ALTRO. In particolare non tronca: se
 * la descrizione e' troppo lunga lo deve dire un errore accanto al campo, non
 * un taglio silenzioso — e cio' che la persona ha scritto deve restare li',
 * altrimenti si trova il modulo azzerato per un errore su un campo solo.
 */
export const plannerPublicationFormValues = (input: {
  description?: unknown;
  license?: unknown;
}): PlannerPublicationFormValues => ({
  description: typeof input.description === "string" ? input.description.trim() : "",
  license: typeof input.license === "string" ? input.license : PLANNER_COMMUNITY_LICENSE_DEFAULT,
});

export interface PlannerPublicationFormErrors {
  description?: string;
  license?: string;
}

/** Gli errori sono CHIAVI di dizionario: il testo lo sceglie l'interfaccia. */
export const plannerPublicationFormErrors = (
  values: PlannerPublicationFormValues,
): PlannerPublicationFormErrors => {
  const errori: PlannerPublicationFormErrors = {};
  if (values.description.length > PLANNER_COMMUNITY_DESCRIPTION_MAX) {
    errori.description = "planner.community.error.descriptionLong";
  }
  if (!(PLANNER_COMMUNITY_LICENSES as readonly string[]).includes(values.license)) {
    errori.license = "planner.community.error.license";
  }
  return errori;
};

export const plannerPublicationFormValid = (values: PlannerPublicationFormValues) =>
  Object.keys(plannerPublicationFormErrors(values)).length === 0;

/** La licenza sicura da mandare al server, una volta che il modulo e' valido. */
export const plannerPublicationLicense = (values: PlannerPublicationFormValues) =>
  ((PLANNER_COMMUNITY_LICENSES as readonly string[]).includes(values.license)
    ? values.license
    : PLANNER_COMMUNITY_LICENSE_DEFAULT) as PlannerCommunityLicense;
