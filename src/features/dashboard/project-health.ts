// ─────────────────────────────────────────────────────────────────────────────
// «DA COMPLETARE» — cosa manca, detto prima che se ne accorga qualcun altro
// (27/7, Cockpit intervento 4).
//
// Marco: «Una sezione "da completare" che dice cosa manca: un progetto pubblico
// senza la versione Storia, tre progetti senza titolo, un numero di telefono
// troppo vicino al bordo.»
//
// È l'opposto di una notifica. Una notifica dice «è successo qualcosa»; questa
// dice **«manca qualcosa, ed ecco cosa»**. Chi apre la Dashboard non ricorda di
// avere tre bozze senza nome di due settimane fa: gliele deve dire lo schermo.
//
// ── LE TRE REGOLE CHE RENDONO UTILE UN ELENCO DEL GENERE ──
//
// 1. **Solo cose vere, mai supposizioni.** «Forse volevi pubblicarlo» è
//    fastidioso e si impara a ignorarlo. «Questo è pubblico e non ha la versione
//    verticale» è un fatto, e si agisce.
//
// 2. **Ognuna con la sua azione.** Un avviso che dice cosa manca e non offre il
//    modo di rimediare fa fare il doppio del lavoro: leggere e poi cercare.
//
// 3. **Silenzio quando non c'è niente da dire.** Un pannello che trova sempre
//    qualcosa da segnalare diventa rumore in una settimana. Se non c'è niente,
//    non compare: è il segnale più forte che si possa dare.
//
// Modulo puro: entrano i progetti, escono le cose da fare. Niente rete, niente
// DOM — le regole si verificano per intero.
// ─────────────────────────────────────────────────────────────────────────────

export interface ProjectLike {
  id: string;
  name: string;
  width: number;
  height: number;
  /** Pubblicato nella galleria. */
  isPublic?: boolean;
  /** Ultimo salvataggio. */
  updatedAt?: string | Date;
  /** Ha una miniatura vera. */
  thumbnailUrl?: string | null;
}

export type TodoKind =
  | "senza-nome"
  | "senza-copertina"
  | "non-completati"
  | "pubblico-senza-verticale"
  | "bozza-ferma"
  | "senza-anteprima";

export interface Todo {
  kind: TodoKind;
  /** Gli id dei progetti a cui si riferisce. Uno o più. */
  ids: string[];
  /** Quanti sono: il pannello lo scrive senza doverlo ricontare. */
  count: number;
}

/**
 * I nomi che l'editor mette da solo a un progetto appena creato.
 *
 * ── UN DIFETTO TROVATO CONTROLLANDO, NON PROVANDO (27/7) ──
 * La prima versione confrontava con «senza titolo» e «untitled». Il nome vero e'
 * `t("dash.untitled")` — cioe' **«Progetto senza titolo»** in italiano e
 * «Untitled project» in inglese, e altre trenta stringhe nelle altre lingue.
 * Nessuna delle due combaciava: la regola non avrebbe segnalato MAI niente, in
 * silenzio, e il pannello sarebbe sembrato semplicemente «vuoto perche' e' tutto
 * a posto».
 *
 * Qui restano i due nomi che coprono la stragrande maggioranza dei casi, ma
 * l'etichetta giusta la passa chi la conosce: il componente ha `t`, questa
 * funzione no. Una regola che indovina la lingua e' una regola che sbaglia.
 */
const NOMI_VUOTI = new Set([
  "",
  "senza titolo",
  "progetto senza titolo",
  "untitled",
  "untitled project",
  "nuovo progetto",
  "new project",
]);

const normalizza = (nome: string): string => nome.trim().toLowerCase();

export const isUnnamed = (nome: string, etichette: readonly string[] = []): boolean => {
  const n = normalizza(nome);
  if (NOMI_VUOTI.has(n)) return true;
  return etichette.some((e) => normalizza(e) === n && n.length > 0);
};

/** Verticale = più alto che largo, con un margine. Un quadrato non lo è. */
export const isVertical = (w: number, h: number): boolean =>
  w > 0 && h > 0 && h / w >= 1.2;

/**
 * Da quanti giorni una bozza è ferma prima di meritare una riga.
 *
 * Quattordici e non tre: un progetto lasciato lì tre giorni è normale, non è un
 * problema. Segnalarlo troppo presto trasforma l'elenco in un rimprovero, e a
 * un rimprovero quotidiano si smette di guardare.
 */
export const GIORNI_FERMA = 14;

/** La data si legge? Serve alle regole che parlano solo di fatti verificabili. */
const dataLeggibile = (data: string | Date | undefined): boolean =>
  Boolean(data) && Number.isFinite(new Date(data as string | Date).getTime());

const GIORNI_IN_CORSO = 7;

const giorniFa = (data: string | Date | undefined, adesso: number): number => {
  if (!data) return 0;
  const t = new Date(data).getTime();
  if (!Number.isFinite(t)) return 0;
  return Math.floor((adesso - t) / 86_400_000);
};

/**
 * Le cose da completare, dalla più utile alla meno.
 *
 * L'ordine non è casuale: prima quello che **gli altri vedono già** — un
 * progetto pubblico incompleto è online adesso — poi quello che riguarda solo
 * chi lavora.
 *
 * `adesso` arriva da fuori invece di leggere l'orologio qui dentro: una funzione
 * che guarda l'ora non si può provare due volte con lo stesso risultato.
 */
export const findTodos = (
  progetti: readonly ProjectLike[],
  adesso: number,
  /** Il nome che l'editor da' ai progetti nuovi, nella lingua di chi guarda. */
  etichetteVuote: readonly string[] = [],
): Todo[] => {
  const out: Todo[] = [];

  const pubbliciSenzaVerticale = progetti
    .filter((p) => p.isPublic && !isVertical(p.width, p.height))
    .map((p) => p.id);
  if (pubbliciSenzaVerticale.length) {
    out.push({
      kind: "pubblico-senza-verticale",
      ids: pubbliciSenzaVerticale,
      count: pubbliciSenzaVerticale.length,
    });
  }

  const senzaAnteprima = progetti
    .filter((p) => p.isPublic && !p.thumbnailUrl)
    .map((p) => p.id);
  if (senzaAnteprima.length) {
    out.push({
      kind: "senza-anteprima",
      ids: senzaAnteprima,
      count: senzaAnteprima.length,
    });
  }

  const senzaNome = progetti
    .filter((p) => isUnnamed(p.name, etichetteVuote))
    .map((p) => p.id);
  if (senzaNome.length) {
    out.push({ kind: "senza-nome", ids: senzaNome, count: senzaNome.length });
  }

  // ── «PROGETTI NON COMPLETATI» (27/7, terza scheda chiesta due volte) ──────
  // La prima versione di questa idea («pronti da pubblicare») e' stata scritta
  // e tolta: scattava su OGNI progetto privato sano, cioe' sulla maggioranza,
  // e un pannello che segnala sempre qualcosa diventa rumore in una settimana.
  //
  // Questa versione e' stretta di proposito: bozze **toccate negli ultimi
  // sette giorni** — lavoro in corso, non archivio. Un progetto di due mesi fa
  // non e' «non completato», e' finito e basta; per quelli c'e' gia'
  // «bozze ferme». Cosi' la scheda dice qualcosa di vero e non insegue tutti.
  const nonCompletati = progetti
    .filter(
      (p) =>
        !p.isPublic &&
        dataLeggibile(p.updatedAt) &&
        giorniFa(p.updatedAt, adesso) <= GIORNI_IN_CORSO,
    )
    .map((p) => p.id);
  if (nonCompletati.length) {
    out.push({
      kind: "non-completati",
      ids: nonCompletati,
      count: nonCompletati.length,
    });
  }

  const senzaCopertina = progetti
    .filter((p) => !p.isPublic && !p.thumbnailUrl && !isUnnamed(p.name, etichetteVuote))
    .map((p) => p.id);
  if (senzaCopertina.length) {
    out.push({
      kind: "senza-copertina",
      ids: senzaCopertina,
      count: senzaCopertina.length,
    });
  }

  const ferme = progetti
    .filter(
      (p) =>
        !p.isPublic &&
        !isUnnamed(p.name, etichetteVuote) &&
        giorniFa(p.updatedAt, adesso) >= GIORNI_FERMA,
    )
    .map((p) => p.id);
  if (ferme.length) {
    out.push({ kind: "bozza-ferma", ids: ferme, count: ferme.length });
  }

  return out;
};

/** C'è qualcosa da dire? Se no, il pannello non compare affatto. */
export const hasTodos = (todos: readonly Todo[]): boolean => todos.length > 0;

/** La chiave di traduzione del testo, una per tipo. */
export const TODO_LABEL_KEY: Record<TodoKind, string> = {
  "senza-nome": "todo.unnamed",
  "pubblico-senza-verticale": "todo.noVertical",
  "bozza-ferma": "todo.stale",
  "senza-anteprima": "todo.noThumb",
  "senza-copertina": "todo.noCover",
  "non-completati": "todo.wip",
};

/** L'azione di ogni riga: specifica, non un generico «Mostrameli». */
export const TODO_CTA_KEY: Record<TodoKind, string> = {
  "senza-nome": "todo.cta.rename",
  "pubblico-senza-verticale": "todo.cta.story",
  "bozza-ferma": "todo.cta.resume",
  "senza-anteprima": "todo.cta.thumb",
  "senza-copertina": "todo.cta.thumb",
  "non-completati": "todo.cta.resume",
};
