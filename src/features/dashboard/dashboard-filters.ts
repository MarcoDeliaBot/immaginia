// ─────────────────────────────────────────────────────────────────────────────
// I FILTRI DELLA DASHBOARD — lo stato, non i pulsanti (27/7, Cockpit 3).
//
// «Filtri raccolti in due menu — filtra e ordina — al posto di dieci pulsanti in
// fila.» È la richiesta di Marco, e il problema non è estetico: dieci controlli
// affiancati non si leggono come dieci scelte, si leggono come rumore. Chi apre
// la Dashboard vuole vedere i propri lavori, non una plancia.
//
// Raccogliendoli sotto un pulsante nasce però un problema nuovo, e serio: **un
// filtro attivo diventa invisibile**. «Non trovo più il volantino» quando in
// realtà è nascosto da un filtro dimenticato è il modo più veloce di far
// pensare che il programma abbia perso il lavoro.
//
// Per questo il pulsante porta sempre **quanti filtri sono attivi**, e c'è un
// modo di azzerarli tutti in un colpo. Il conto sta qui, con i suoi test,
// perché sbagliarlo non dà errore: dà un pulsante che dice «nessun filtro»
// mentre metà dei progetti sono nascosti.
// ─────────────────────────────────────────────────────────────────────────────

export type SortMode = "recent" | "oldest" | "name";
export type TabMode = "active" | "archived" | "trash";

export interface FilterState {
  /** Formato del progetto: «post», «storia», «A4»… `null` = tutti. */
  kind: string | null;
  /** Solo i preferiti. */
  starred: boolean;
  /** Una cartella precisa. `null` = tutte. */
  folder: string | null;
  /** Testo cercato. */
  search: string;
}

export const EMPTY_FILTERS: FilterState = {
  kind: null,
  starred: false,
  folder: null,
  search: "",
};

/**
 * Quanti filtri stanno nascondendo qualcosa.
 *
 * La scheda **non** conta: «attivi», «archiviati» e «cestino» sono tre posti
 * diversi, non un filtro sullo stesso posto. Contarla direbbe «1 filtro attivo»
 * a chi sta semplicemente guardando i propri progetti, e un contatore che dice
 * sempre uno smette di significare qualcosa.
 */
export const activeFilterCount = (f: FilterState): number => {
  let n = 0;
  if (f.kind) n++;
  if (f.starred) n++;
  if (f.folder) n++;
  if (f.search.trim()) n++;
  return n;
};

export const hasActiveFilters = (f: FilterState): boolean => activeFilterCount(f) > 0;

/**
 * Azzera i filtri **senza toccare la scheda**.
 *
 * Chi preme «togli i filtri» mentre guarda l'archivio vuole vedere tutto
 * l'archivio, non essere riportato ai progetti attivi. Riportarlo altrove
 * sarebbe una sorpresa, e le sorprese in un elenco di file si pagano care.
 */
export const clearFilters = (): FilterState => ({ ...EMPTY_FILTERS });

/**
 * Il perché di ogni filtro attivo, per dirlo con parole.
 *
 * Torna le chiavi di traduzione con il loro valore: chi legge «Formato: A4 ·
 * Preferiti» capisce subito cosa togliere. «2 filtri attivi» dice quanti, non
 * quali — e quando non trovi un file ti serve sapere *quali*.
 */
export interface ActiveFilter {
  id: "kind" | "starred" | "folder" | "search";
  /** Il valore da mostrare, già pronto. Vuoto per i filtri senza valore. */
  value: string;
}

export const describeFilters = (
  f: FilterState,
  nomeCartella: (id: string) => string | undefined,
): ActiveFilter[] => {
  const out: ActiveFilter[] = [];
  if (f.kind) out.push({ id: "kind", value: f.kind });
  if (f.starred) out.push({ id: "starred", value: "" });
  if (f.folder) out.push({ id: "folder", value: nomeCartella(f.folder) ?? "" });
  const cercato = f.search.trim();
  if (cercato) out.push({ id: "search", value: cercato });
  return out;
};

/**
 * Toglie un filtro solo, lasciando gli altri.
 *
 * Serve alle etichette: ognuna ha la sua crocetta. Togliere tutto quando se ne
 * voleva togliere uno è il genere di scorciatoia che costringe a rifare da capo
 * la selezione.
 */
export const removeFilter = (f: FilterState, id: ActiveFilter["id"]): FilterState => {
  switch (id) {
    case "kind":
      return { ...f, kind: null };
    case "starred":
      return { ...f, starred: false };
    case "folder":
      return { ...f, folder: null };
    case "search":
      return { ...f, search: "" };
    default:
      return f;
  }
};

/**
 * Il nome del criterio di ordinamento, per scriverlo sul pulsante.
 *
 * Sul pulsante ci va il criterio **corrente**, non la parola «Ordina»: così si
 * sa come è ordinato l'elenco senza doverlo aprire. È l'informazione che serve
 * più spesso, e costa zero clic.
 */
export const SORT_LABEL_KEY: Record<SortMode, string> = {
  recent: "dash.sort.recent",
  oldest: "dash.sort.oldest",
  name: "dash.sort.name",
};

export const isSortMode = (valore: unknown): valore is SortMode =>
  valore === "recent" || valore === "oldest" || valore === "name";
