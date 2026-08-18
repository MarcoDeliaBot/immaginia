// ─────────────────────────────────────────────────────────────────────────────
// COMMUNITY PLANNER — LOGICA PURA (voce 125).
//
// Qui non si tocca il database: ci sono soltanto le decisioni che si possono
// misurare senza. Sono quattro, e ognuna chiude un difetto che il codice
// precedente aveva davvero.
//
// 1. LA PIEGA DELLA RICERCA È UNA SOLA. La colonna la piega Postgres con
//    `translate(lower(…), FROM, TO)`, il testo cercato lo piega JavaScript.
//    Se le due pieghe divergono anche di un carattere la ricerca smette di
//    trovare, e nessuno se ne accorge finché qualcuno non cerca «Città».
//    Perciò la mappa è UNA — `FOLD_PAIRS` — e le due stringhe passate a
//    `translate()` sono DERIVATE da quella, non riscritte a mano.
//    ⚠️ Niente `normalize("NFD")`: toglierebbe accenti che `translate()` non
//    conosce, e la divergenza tornerebbe dalla finestra. Solo mappe 1:1, per
//    lo stesso motivo per cui «ß→ss» non è in elenco.
//    ⚠️ La chiocciola iniziale si toglie: sulla scheda l'autore senza nome si
//    legge «@ada», e chi cerca copia quello che vede.
//
// 2. I JOLLY DI LIKE SONO TESTO. Il server costruiva `%${q}%` a mano: `q=%`
//    restituiva l'intera galleria e `q=_` qualunque titolo di un carattere.
//    Si scherma con `\` e si dichiara `ESCAPE '\'` nella query.
//
// 3. LA PAGINAZIONE È A CHIAVE COMPOSITA, NON A OFFSET. Due temi pubblicati
//    nello stesso istante non hanno un ordine definito sotto `ORDER BY
//    "publishedAt" DESC`: fra una pagina e l'altra si scambiano di posto, e il
//    lettore vede una scheda due volte e un'altra mai.
//
// 4. UNA FINESTRA DI SOLE RIGHE ILLEGGIBILI NON DIVENTA «NON C'È NIENTE».
//    Gli snapshot corrotti non si mostrano, ma la pagina non finisce lì: si
//    riprova con la finestra successiva, fino a un tetto, portandosi dietro il
//    cursore dell'ultima riga CONSUMATA e contando quante se ne sono saltate.
//    Il tetto esiste perché una galleria interamente corrotta non deve
//    trasformare una richiesta in una scansione dell'intera tabella.
// ─────────────────────────────────────────────────────────────────────────────

import type { PlannerCustomStyle } from "@/features/planner/planner-style";
import {
  PLANNER_COMMUNITY_LICENSES,
  PLANNER_COMMUNITY_LICENSE_DEFAULT,
  PLANNER_COMMUNITY_REPORT_REASONS,
  plannerCommunityLicense,
  type PlannerCommunityLicense,
  type PlannerCommunityReportReason,
} from "@/features/planner/planner-community-terms";

export const PLANNER_COMMUNITY_PAGE_DEFAULT = 24;
export const PLANNER_COMMUNITY_PAGE_MAX = 48;
export const PLANNER_COMMUNITY_SEARCH_MAX = 80;
export const PLANNER_COMMUNITY_HANDLE_MAX = 40;
export const PLANNER_COMMUNITY_CURSOR_ID_MAX = 100;
export const PLANNER_COMMUNITY_REPORT_DETAILS_MAX = 1_000;
/** Quante finestre al massimo per una sola richiesta, se le righe sono illeggibili. */
export const PLANNER_COMMUNITY_REFILL_CAP = 4;

export {
  PLANNER_COMMUNITY_LICENSES,
  PLANNER_COMMUNITY_LICENSE_DEFAULT,
  PLANNER_COMMUNITY_REPORT_REASONS,
  plannerCommunityLicense,
  type PlannerCommunityLicense,
  type PlannerCommunityReportReason,
};

/** Il carattere di fuga dichiarato nella clausola `ESCAPE` della query. */
export const PLANNER_LIKE_ESCAPE = "\\";

/**
 * L'unica fonte della piega. Ogni voce è 1:1 perché `translate()` lo è:
 * sostituisce il carattere in posizione N di FROM con quello in posizione N
 * di TO. Le lettere già senza segni non entrano — le lascia stare `lower()`.
 */
const FOLD_PAIRS: readonly (readonly [string, string])[] = [
  ["àáâãäåāăą", "a"],
  ["èéêëēĕėęě", "e"],
  ["ìíîïĩīĭįı", "i"],
  ["òóôõöøōŏő", "o"],
  ["ùúûüũūŭůűų", "u"],
  ["çćĉċč", "c"],
  ["ñńņň", "n"],
  ["ýÿŷ", "y"],
  ["żźž", "z"],
  ["śšşŝ", "s"],
  ["ľĺłŀ", "l"],
  ["ďđð", "d"],
  ["ţťŧ", "t"],
  ["ĝğġģ", "g"],
  ["ĥħ", "h"],
  ["ĵ", "j"],
  ["ķ", "k"],
  ["ŕŗř", "r"],
];

const FOLD_MAP = new Map<string, string>();
for (const [sorgenti, destinazione] of FOLD_PAIRS) {
  for (const carattere of sorgenti) FOLD_MAP.set(carattere, destinazione);
}

/** I due argomenti di `translate()`, DERIVATI dalla mappa: non si riscrivono. */
export const PLANNER_SEARCH_FOLD_FROM = [...FOLD_MAP.keys()].join("");
export const PLANNER_SEARCH_FOLD_TO = [...FOLD_MAP.values()].join("");

/**
 * Minuscole, accenti piegati, chiocciola iniziale tolta, spazi compattati,
 * lunghezza limitata. È la stessa forma in cui la query vede la colonna.
 */
export const foldPlannerSearch = (value: unknown): string => {
  if (typeof value !== "string") return "";
  let piegato = "";
  for (const carattere of value.toLowerCase()) {
    piegato += FOLD_MAP.get(carattere) ?? carattere;
  }
  return piegato
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^@+/, "")
    .trim()
    .slice(0, PLANNER_COMMUNITY_SEARCH_MAX);
};

/**
 * `\`, `%` e `_` diventano testo. La barra rovescia va per prima: schermarla
 * dopo raddoppierebbe anche le fughe appena inserite.
 */
export const escapePlannerLike = (value: string): string =>
  value.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");

/** Il pattern completo, o `null` quando non c'è niente da cercare. */
export const plannerSearchPattern = (raw: unknown): string | null => {
  const piegato = foldPlannerSearch(raw);
  return piegato ? `%${escapePlannerLike(piegato)}%` : null;
};

export const plannerCommunityPageSize = (raw: unknown): number => {
  const richiesta = Number(raw);
  if (!Number.isSafeInteger(richiesta) || richiesta <= 0) {
    return PLANNER_COMMUNITY_PAGE_DEFAULT;
  }
  return Math.min(richiesta, PLANNER_COMMUNITY_PAGE_MAX);
};

// ── IL CURSORE ──────────────────────────────────────────────────────────────

export interface PlannerGalleryCursor {
  /** Millisecondi: la stessa unità che il gateway confronta nella query. */
  publishedAt: number;
  id: string;
}

export const encodePlannerGalleryCursor = (cursor: PlannerGalleryCursor): string =>
  Buffer.from(JSON.stringify({ publishedAt: cursor.publishedAt, id: cursor.id })).toString("base64url");

/**
 * Rifiuta tutto ciò che non abbiamo scritto noi, e rifiuta restituendo `null`.
 * ⚠️ Il ripiego «se non lo capisco riparto dall'inizio» è il modo più rapido
 * per far ricomparire le stesse schede senza che nessuno se ne accorga: chi
 * chiama deve poter rispondere 400.
 */
export const decodePlannerGalleryCursor = (raw: unknown): PlannerGalleryCursor | null => {
  if (typeof raw !== "string" || !raw || raw.length > 400) return null;
  let letto: unknown;
  try {
    letto = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!letto || typeof letto !== "object" || Array.isArray(letto)) return null;
  const { publishedAt, id } = letto as { publishedAt?: unknown; id?: unknown };
  if (typeof publishedAt !== "number" || !Number.isSafeInteger(publishedAt) || publishedAt <= 0) {
    return null;
  }
  if (typeof id !== "string" || !id || id.length > PLANNER_COMMUNITY_CURSOR_ID_MAX) return null;
  return { publishedAt, id };
};

/**
 * Taglia la riga di sonda e produce il cursore dall'ultima riga TENUTA.
 * ⚠️ Emetterlo dall'ultima riga LETTA salta una scheda a ogni pagina, e la
 * galleria sembra soltanto più corta: nessun errore, nessun rosso, un buco.
 */
export const plannerCommunityPage = <T>(
  rows: readonly T[],
  limit: number,
  cursorOf: (row: T) => PlannerGalleryCursor,
): { items: T[]; nextCursor: string | null } => {
  const items = rows.slice(0, limit);
  const ancora = rows.length > limit && items.length > 0;
  return {
    items,
    nextCursor: ancora ? encodePlannerGalleryCursor(cursorOf(items[items.length - 1])) : null,
  };
};

// ── L'AUTORE ────────────────────────────────────────────────────────────────

export interface PlannerCommunityAuthor {
  id: string;
  name: string | null;
  handle: string | null;
  profileHref: string | null;
}

/** Un handle è un segmento di URL: o è fatto di caratteri suoi, o non c'è. */
const handleValido = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const pulito = value.trim();
  if (!pulito || pulito.length > PLANNER_COMMUNITY_HANDLE_MAX) return null;
  return /^[a-zA-Z0-9_.-]+$/.test(pulito) && !pulito.includes("..") ? pulito : null;
};

/**
 * Ricostruisce l'autore campo per campo dalle colonne canoniche dell'account.
 * ⚠️ Costruito, non copiato: una riga passata per intero porterebbe dentro
 * `email` e `password` alla prima query che le seleziona per sbaglio. E il
 * nome mancante resta `null`: «Autore sconosciuto» è testo di prodotto e vive
 * in una lingua sola, quindi lo sceglie l'interfaccia.
 */
export const plannerCommunityAuthor = (row: {
  authorId: string;
  authorName?: string | null;
  authorHandle?: string | null;
}): PlannerCommunityAuthor => {
  const handle = handleValido(row.authorHandle);
  const name = typeof row.authorName === "string" && row.authorName.trim()
    ? row.authorName.trim().slice(0, 80)
    : null;
  return {
    id: row.authorId,
    name,
    handle,
    profileHref: handle ? `/u/${encodeURIComponent(handle)}` : null,
  };
};

// ── IL CONFINE VERSO IL DATABASE ────────────────────────────────────────────

export interface PlannerCommunityPublication {
  id: string;
  sourceStyleId: string;
  authorId: string;
  title: string;
  description: string | null;
  license: PlannerCommunityLicense;
  /** ⚠️ Puo essere `null`: uno snapshot illeggibile non fa cadere la pagina. */
  style: PlannerCustomStyle | null;
  snapshotRevision: number;
  revision: number;
  copyCount: number;
  favoriteCount: number;
  /** Millisecondi. */
  publishedAt: number;
  updatedAt: number;
  withdrawnAt: number | null;
}

export interface PlannerCommunityRow {
  publication: PlannerCommunityPublication;
  authorName: string | null;
  authorHandle: string | null;
  /** Solo per CHI GUARDA: senza sessione è sempre `false`, mai ereditato. */
  favorited: boolean;
}

export interface PlannerCommunityListQuery {
  /** Il testo piegato, per registri e diagnostica. `null` se non si cerca. */
  search: string | null;
  /** Il pattern LIKE già schermato, da usare con `ESCAPE '\'`. */
  pattern: string | null;
  limit: number;
  cursor: PlannerGalleryCursor | null;
  viewerId: string | null;
}

export interface PlannerCommunityReportInput {
  publicationId: string;
  reporterId: string;
  reason: PlannerCommunityReportReason;
  details: string | null;
  authorId: string;
  title: string;
}

export const PLANNER_COMMUNITY_MODERATION_ACTIONS = ["withdraw", "restore"] as const;
export type PlannerCommunityModerationAction =
  (typeof PLANNER_COMMUNITY_MODERATION_ACTIONS)[number];

export interface PlannerCommunityModerationInput {
  publicationId: string;
  withdrawn: boolean;
  actorId: string;
  action: PlannerCommunityModerationAction | string;
  reason: string;
}

export interface PlannerCommunityModerationOutcome {
  id: string;
  revision: number;
  withdrawn: boolean;
  /** `false` quando era già in quello stato: nessuna revisione, nessun audit. */
  changed: boolean;
}

/**
 * Iniezione esplicita, come `DipendenzeInvio` e `PlannerFontBinaryLoader`: è
 * l'unico schema che questo repo usa, ed è ciò che rende le rotte provabili
 * senza un Postgres in produzione — e provabili CON un Postgres vero in locale.
 */
export interface PlannerCommunityGateway {
  list(query: PlannerCommunityListQuery): Promise<PlannerCommunityRow[]>;
  /** Solo pubblicazioni VISIBILI: una ritirata non è un bersaglio valido. */
  find(publicationId: string, viewerId?: string | null): Promise<PlannerCommunityRow | null>;
  addReport(input: PlannerCommunityReportInput): Promise<"created" | "duplicate">;
  /** Stato, revisione e registro in UNA transazione: o tutto, o niente. */
  moderate(input: PlannerCommunityModerationInput): Promise<PlannerCommunityModerationOutcome | null>;
  setFavorite(
    publicationId: string,
    userId: string,
    favorite: boolean,
  ): Promise<{ favorited: boolean; favoriteCount: number } | null>;
}

// ── LA RACCOLTA DI UNA PAGINA, CON LE RIGHE ILLEGGIBILI DI MEZZO ────────────

export interface PlannerCommunityCollected {
  items: PlannerCommunityRow[];
  nextCursor: string | null;
  /** Quante righe illeggibili sono state saltate per comporre questa pagina. */
  skipped: number;
  windows: number;
  /** Vero quando il tetto ha fermato la raccolta prima di riempire la pagina. */
  capReached: boolean;
}

/**
 * ⚠️ Il difetto che questa funzione chiude: prima si tagliava a `limit` e POI si
 * buttavano via le righe illeggibili. Una finestra intera di snapshot corrotti
 * produceva `data: []` con un `nextCursor` valido — cioè «non c'è niente» detto
 * mentre c'era dell'altro — e l'interfaccia, che mostrava «Mostra altri» solo
 * quando l'elenco non era vuoto, diventava un vicolo cieco.
 *
 * Il cursore avanza sull'ultima riga CONSUMATA, illeggibile compresa: saltare
 * una riga non deve mai voler dire ripresentarla al giro dopo.
 */
export const collectPlannerCommunityPage = async (
  fetchWindow: (cursor: PlannerGalleryCursor | null) => Promise<PlannerCommunityRow[]>,
  limit: number,
  cursor: PlannerGalleryCursor | null,
  cap: number = PLANNER_COMMUNITY_REFILL_CAP,
): Promise<PlannerCommunityCollected> => {
  const items: PlannerCommunityRow[] = [];
  let skipped = 0;
  let windows = 0;
  let esaurito = false;
  let corrente = cursor;
  let ultima: PlannerGalleryCursor | null = null;

  while (items.length < limit && windows < cap) {
    windows += 1;
    const righe = await fetchWindow(corrente);
    const ancora = righe.length > limit;
    const finestra = righe.slice(0, limit);
    if (!finestra.length) {
      esaurito = true;
      break;
    }
    let indice = 0;
    for (; indice < finestra.length; indice += 1) {
      const riga = finestra[indice];
      ultima = { publishedAt: riga.publication.publishedAt, id: riga.publication.id };
      if (riga.publication.style !== null) items.push(riga);
      else skipped += 1;
      if (items.length === limit) break;
    }
    const consumataTutta = indice >= finestra.length - 1;
    if (items.length === limit) {
      // Se la riga che ha riempito la pagina era anche l'ultima disponibile,
      // non c'è un «dopo» da promettere.
      esaurito = !ancora && consumataTutta;
      break;
    }
    if (!ancora) {
      esaurito = true;
      break;
    }
    corrente = ultima;
  }

  return {
    items,
    nextCursor: esaurito || !ultima ? null : encodePlannerGalleryCursor(ultima),
    skipped,
    windows,
    capReached: !esaurito && items.length < limit,
  };
};

const iso = (value: number | null) =>
  typeof value === "number" && Number.isFinite(value) ? new Date(value).toISOString() : null;

/**
 * La forma pubblica di una scheda. `authorId` resta perché l'interfaccia deve
 * poter riconoscere le proprie pubblicazioni; tutto il resto dell'account
 * passa da `plannerCommunityAuthor`.
 */
export const plannerCommunityCardResponse = (row: PlannerCommunityRow) => ({
  id: row.publication.id,
  sourceStyleId: row.publication.sourceStyleId,
  authorId: row.publication.authorId,
  author: plannerCommunityAuthor({
    authorId: row.publication.authorId,
    authorName: row.authorName,
    authorHandle: row.authorHandle,
  }),
  title: row.publication.title,
  description: row.publication.description,
  license: row.publication.license,
  style: row.publication.style,
  snapshotRevision: row.publication.snapshotRevision,
  revision: row.publication.revision,
  copyCount: row.publication.copyCount,
  favoriteCount: row.publication.favoriteCount,
  favorited: row.favorited,
  publishedAt: iso(row.publication.publishedAt),
  updatedAt: iso(row.publication.updatedAt),
});
