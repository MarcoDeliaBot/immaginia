// ─────────────────────────────────────────────────────────────────────────────
// TEAM, RUOLI E FLUSSO DI APPROVAZIONE (25/7).
//
// Modulo **puro**: sa chi può fare cosa e quali passaggi di stato hanno senso.
// Nessuna query, nessuna data di sistema — quindi è verificabile per intero.
//
// Il principio che guida i permessi: **chi approva non è chi esegue**. Un
// flusso in cui l'autore approva il proprio lavoro non è un flusso di
// approvazione, è un pulsante. Per questo `approve` non è concesso a `editor`.
// ─────────────────────────────────────────────────────────────────────────────

/** Le colonne della board. L'ordine è quello del lavoro, e conta. */
export const PROJECT_STAGES = [
  "bozza",
  "lavorazione",
  "revisione",
  // ── «CONTROLLO TESTI» (4/8, richiesta di Marco) ──
  // Era l'unica delle cinque colonne chieste il 26/7 che non fosse mai stata
  // costruita: le altre quattro c'erano dal 25/7, e la voce risultava aperta
  // per intero perché nessuno era andato a guardare.
  //
  // ⚠️ PERCHÉ È UNA COLONNA E NON UNA SPUNTA SULLA REVISIONE. Sono due
  // controlli con due domande diverse, e quasi sempre due persone diverse: la
  // revisione chiede «questo lavoro va bene?», il controllo testi chiede «le
  // parole sono giuste?» — refusi, nomi, prezzi, numeri di telefono. Metterli
  // insieme significa che il secondo si fa «già che ci sono», cioè non si fa.
  //
  // ⚠️ E NON SI SALTA, come la revisione. Dopo una revisione si passa DI QUI:
  // se si potesse andare dritti in `approvato`, il controllo testi sarebbe
  // facoltativo e quindi inutile — è lo stesso ragionamento già scritto qui
  // sotto per la revisione, applicato alla colonna nuova.
  "controlloTesti",
  "approvato",
  // ── «PUBBLICATO» (30/7, richiesta di Marco) ──
  // «Approvato» dice che il lavoro va bene; NON dice che e' uscito. Fra le due
  // cose passano giorni, ed e' esattamente li' che un lavoro finito si perde:
  // approvato il lunedi', nessuno sa se il venerdi' e' andato online. Sono due
  // domande diverse e meritano due colonne.
  "pubblicato",
] as const;

export type ProjectStage = (typeof PROJECT_STAGES)[number];

export const STAGE_LABELS: Record<ProjectStage, string> = {
  bozza: "Bozza",
  lavorazione: "In lavorazione",
  revisione: "In revisione",
  controlloTesti: "Controllo testi",
  approvato: "Approvato",
  pubblicato: "Pubblicato",
};

export const isProjectStage = (value: unknown): value is ProjectStage =>
  PROJECT_STAGES.includes(String(value) as ProjectStage);

/**
 * Ruoli su un progetto, dal più al meno potente.
 * · `owner`     — chi ha creato il progetto: può tutto, compreso invitare.
 * · `approver`  — può approvare e rimandare indietro, non modificare il canvas.
 * · `editor`    — lavora al progetto e lo manda in revisione; **non approva**.
 * · `commenter` — vede e commenta soltanto.
 */
export const PROJECT_ROLES = ["owner", "approver", "editor", "commenter"] as const;
export type ProjectRole = (typeof PROJECT_ROLES)[number];

export const ROLE_LABELS: Record<ProjectRole, string> = {
  owner: "Proprietario",
  approver: "Approvatore",
  editor: "Redattore",
  commenter: "Commentatore",
};

export const isProjectRole = (value: unknown): value is ProjectRole =>
  PROJECT_ROLES.includes(String(value) as ProjectRole);

export type ProjectAction =
  | "view"
  | "comment"
  | "edit"
  | "submit" // manda in revisione
  | "approve" // approva o rimanda indietro
  | "manageMembers";

const PERMISSIONS: Record<ProjectRole, ProjectAction[]> = {
  owner: ["view", "comment", "edit", "submit", "approve", "manageMembers"],
  approver: ["view", "comment", "approve"],
  editor: ["view", "comment", "edit", "submit"],
  commenter: ["view", "comment"],
};

export const can = (role: ProjectRole | null, action: ProjectAction): boolean =>
  !!role && PERMISSIONS[role].includes(action);

/**
 * Passaggi ammessi fra le colonne.
 *
 * Non è un grafo completo di proposito:
 * · da `bozza` non si salta in `approvato` — se si potesse, la revisione
 *   sarebbe facoltativa e quindi inutile;
 * · da `approvato` si torna indietro solo in `lavorazione`: riaprire un
 *   lavoro approvato significa rimetterci le mani, non rimetterlo in coda;
 * · in `pubblicato` si entra SOLO da `approvato` (30/7): pubblicare qualcosa
 *   che nessuno ha approvato e' esattamente il difetto che questo flusso
 *   esiste per impedire, e permetterlo renderebbe facoltativa l'approvazione
 *   come saltare la revisione renderebbe facoltativa la revisione;
 * · da `pubblicato` si torna in `lavorazione`: ritirare una cosa pubblicata
 *   vuol dire rimetterci le mani, non rimetterla in coda di approvazione.
 */
const TRANSITIONS: Record<ProjectStage, ProjectStage[]> = {
  bozza: ["lavorazione"],
  lavorazione: ["bozza", "revisione"],
  revisione: ["lavorazione", "controlloTesti"],
  // Da qui si va avanti (approvato) o si rimanda a chi scrive (lavorazione).
  // NON si torna in `revisione`: rifare la stessa revisione sullo stesso testo
  // e' un giro a vuoto — se il testo cambia, cambia in `lavorazione`.
  controlloTesti: ["lavorazione", "approvato"],
  approvato: ["lavorazione", "pubblicato"],
  pubblicato: ["lavorazione"],
};

/** L'azione necessaria per compiere un dato passaggio. */
export const actionForTransition = (
  from: ProjectStage,
  to: ProjectStage,
): ProjectAction =>
  // Entrare in "approvato" o uscirne è approvazione; tutto il resto è lavoro.
  // Anche PUBBLICARE pretende `approve`: mettere una cosa davanti ai clienti
  // e' l'atto piu' irreversibile del flusso, e non puo' pesare meno che dire
  // «va bene». Chi puo' approvare puo' pubblicare; chi esegue, no.
  to === "approvato" || from === "approvato" || to === "pubblicato" || from === "pubblicato"
    ? "approve"
    : "submit";

export interface TransitionCheck {
  allowed: boolean;
  /** Perché no, in italiano: il messaggio arriva dritto all'interfaccia. */
  reason?: string;
}

export const canMoveStage = ({
  from,
  to,
  role,
}: {
  from: ProjectStage;
  to: ProjectStage;
  role: ProjectRole | null;
}): TransitionCheck => {
  if (from === to) return { allowed: false, reason: "È già in questa colonna." };
  if (!TRANSITIONS[from].includes(to)) {
    return {
      allowed: false,
      reason:
        to === "approvato" && from === "bozza"
          ? "Una bozza deve prima passare dalla revisione."
          : `Da «${STAGE_LABELS[from]}» non si passa a «${STAGE_LABELS[to]}».`,
    };
  }
  const action = actionForTransition(from, to);
  if (!can(role, action)) {
    return {
      allowed: false,
      reason:
        action === "approve"
          ? "Serve il ruolo Approvatore o Proprietario."
          : "Serve un ruolo che possa modificare il progetto.",
    };
  }
  return { allowed: true };
};

/** Le colonne raggiungibili da qui con questo ruolo: le mostra la board. */
export const nextStages = (
  from: ProjectStage,
  role: ProjectRole | null,
): ProjectStage[] =>
  TRANSITIONS[from].filter((to) => canMoveStage({ from, to, role }).allowed);

/**
 * Un membro può essere rimosso? Il proprietario no: un progetto senza
 * proprietario non ha più nessuno che possa invitare o approvare.
 */
export const canRemoveMember = ({
  actorRole,
  targetRole,
}: {
  actorRole: ProjectRole | null;
  targetRole: ProjectRole;
}): TransitionCheck => {
  if (targetRole === "owner") {
    return {
      allowed: false,
      reason: "Il proprietario non può essere rimosso dal progetto.",
    };
  }
  if (!can(actorRole, "manageMembers")) {
    return { allowed: false, reason: "Solo il proprietario gestisce il team." };
  }
  return { allowed: true };
};

/** Stesso principio per il cambio di ruolo. */
export const canChangeRole = ({
  actorRole,
  targetRole,
  nextRole,
}: {
  actorRole: ProjectRole | null;
  targetRole: ProjectRole;
  nextRole: ProjectRole;
}): TransitionCheck => {
  if (targetRole === "owner" || nextRole === "owner") {
    return {
      allowed: false,
      reason: "La proprietà del progetto non si assegna da qui.",
    };
  }
  if (!can(actorRole, "manageMembers")) {
    return { allowed: false, reason: "Solo il proprietario gestisce il team." };
  }
  return { allowed: true };
};

export interface BoardProject {
  id: string;
  name: string;
  stage: ProjectStage;
  updatedAt: string;
}

/** Raggruppa per colonna mantenendo l'ordine delle colonne. */
export const groupByStage = (
  projects: BoardProject[],
): { stage: ProjectStage; label: string; projects: BoardProject[] }[] =>
  PROJECT_STAGES.map((stage) => ({
    stage,
    label: STAGE_LABELS[stage],
    projects: projects.filter((project) => project.stage === stage),
  }));
