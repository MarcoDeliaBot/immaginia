// ─────────────────────────────────────────────────────────────────────────────
// `demo` È UN ID RISERVATO, E QUESTA È L'UNICA DEFINIZIONE (voce 105)
//
// ── PERCHÉ ESISTE ──
// `/demo` monta l'editor vero su un progetto finto il cui id è la stringa
// `"demo"`. Fin qui è un espediente onesto: senza account non c'è nessuna riga
// nel database da aprire. Il difetto era che il resto del prodotto non lo
// sapeva — l'editor mandava i salvataggi a `/api/projects/demo`, la barra
// diceva «Salvato», Condividi copiava un indirizzo. Dal 6/9 i download locali
// sono consentiti: l'account serve per conservare il progetto online.
//
// ── PERCHÉ IN `lib/` E NON DENTRO L'EDITOR ──
// Questa costante la devono leggere DUE lati che non si conoscono: il browser,
// per non chiedere; e il server, per rifiutare a chi chiede lo stesso. Una
// seconda copia della stringa da qualche parte sarebbe il modo esatto in cui
// i due lati finiscono per non essere più d'accordo.
//
// ── ⚠️ QUI DENTRO NON C'È STATO ──
// Niente variabili modificabili, niente React, niente DOM: questo file lo
// importa anche il server, dove un modulo è condiviso fra tutte le richieste e
// una variabile scritta da una la leggerebbe un'altra. Lo stato del blocco —
// che è per forza di una sola pagina — vive in
// `features/editor/utils/demo-blocco.ts`, che il server non importa mai.
//
// ── ⚠️ E NEMMENO LE CHIAVI DEL DIZIONARIO ──
// `check-quality-budgets.mjs` pretende che chi NOMINA una chiave di
// `en-editor.ts` registri quel pezzo di dizionario. Questo file lo importa il
// server, che non registra niente e non deve: le quattro frasi che spiegano il
// divieto vivono in `registrazione-demo-dialog.tsx`, che è chi le mostra.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * L'id del progetto finto di `/demo`.
 *
 * ⚠️ È riservato anche come nome utente: `users.ts` lo tiene nell'elenco degli
 * handle che nessuno può prendersi. Le due riserve si difendono a vicenda.
 */
export const ID_PROGETTO_DEMO = "demo";

/** true se questo id è quello riservato alla demo. */
export const eProgettoDemo = (id: string | null | undefined): boolean =>
  id === ID_PROGETTO_DEMO;

/**
 * Le quattro cose che in demo NON si fanno.
 *
 * ── ⚠️ NON È UN ELENCO DI PULSANTI, È UN ELENCO DI EFFETTI ──
 * Sono raggruppate per quello che PRODUCONO, non per dove stanno
 * nell'interfaccia: `esporta` copre il menu Scarica, i comandi della
 * tavolozza, la campagna multi-formato, il WebP e lo zip del pannello Hero,
 * il filmato e la GIF di Anima, lo zip del blocco, l'SVG del codice a barre
 * (scaricato E copiato) e la copia di soccorso dell'uscita: un effetto solo,
 * «esce qualcosa da qui». Un elenco fatto sui pulsanti sarebbe già vecchio
 * al prossimo pulsante.
 *
 * ⚠️ E NON PORTA UN NUMERO. Una versione precedente diceva «sedici
 * pulsanti»: una cifra scritta a memoria, che nessuno avrebbe aggiornato e
 * che al primo pulsante nuovo diventava falsa restando autorevole.
 * L'inventario vero — misurato, con i file e le righe — sta in
 * `e2e/smoke-demo-limitata.mjs`, dove viene anche eseguito.
 */
export const AZIONI_VIETATE_IN_DEMO = [
  "salva",
  "condividi",
  "pubblica",
  // Marco, 9/9: in demo NON si scarica senza registrarsi. L'esenzione nata
  // coi sei percorsi (8/9) apriva la porta che la voce 105 tiene chiusa.
  "esporta",
] as const;

export type AzioneDemo = (typeof AZIONI_VIETATE_IN_DEMO)[number];

// ─────────────────────────────────────────────────────────────────────────────
// IL LATO SERVER: QUALI RICHIESTE STANNO SCRIVENDO SUL PROGETTO DEMO
//
// ── ⚠️ LA PRIMA STESURA ERA UN GUASTO, E VA SCRITTO ──
// Diceva: «`demo` è riservato OVUNQUE sotto /api, così anche le rotte che non
// esistono ancora lo rifiutano il giorno che nascono». Regola elegante,
// misurata su una cosa sola — che nessuna rotta ha un segmento *letterale*
// `demo` — e cioè misurata sulla domanda sbagliata. Il segmento non è
// letterale: è un **id**, e gli id li scrivono gli utenti. Una bacheca
// chiamata `demo`, un kit di marchio `demo`, una cartella `demo`, un planner
// `demo`, un ticket `demo`, una voce di roadmap `demo` con il suo voto:
// `/api/boards/demo`, `/api/brand/demo`, `/api/folders/demo`,
// `/api/planners/demo`, `/api/planner-styles/demo`, `/api/tickets/demo`,
// `/api/roadmap/demo/voto` sarebbero diventati **403 su dati veri di clienti
// veri** — un guasto nato dalla protezione, che è la specie peggiore perché
// nessuno lo va a cercare lì.
//
// La regola giusta non è «ovunque»: è «nelle posizioni dove quel segmento è
// per forza un id di PROGETTO». Sono poche e si elencano. Costa che una rotta
// nuova vada aggiunta a mano — ed è il prezzo giusto: meglio ricordarsi di
// aggiungere una riga che rompere sette rotte che non c'entrano niente.
// ─────────────────────────────────────────────────────────────────────────────

/** I metodi che PRODUCONO un effetto: gli unici che questa guardia guarda. */
const MUTAZIONI = new Set(["POST", "PATCH", "PUT", "DELETE"]);

/**
 * Un segmento dell'indirizzo, decodificato.
 *
 * ⚠️ `%64emo` È `demo`, e senza questa decodifica sarebbe passato: il browser
 * non lo scrive mai così, ma chi prova un bypass sì — ed è esattamente la
 * persona per cui questa guardia esiste.
 *
 * ⚠️ E `decodeURIComponent` **solleva** su un escape monco (`%`, `%z`, `%E0%`).
 * Senza il `try` un indirizzo malformato non sarebbe stato rifiutato: avrebbe
 * fatto cadere il middleware, cioè un 500 su una rotta qualsiasi. Su un
 * escape rotto si tiene il segmento grezzo, che non combacia con `demo` e
 * quindi passa — e a quel punto è la rotta a rifiutarlo, come ha sempre fatto.
 */
const decodi = (segmento: string): string => {
  try {
    return decodeURIComponent(segmento);
  } catch {
    return segmento;
  }
};

/**
 * Le posizioni in cui un segmento È un id di progetto. `null` sta per
 * «qualunque segmento», e l'ultimo `"*"` per «e tutto quello che segue».
 *
 * ⚠️ MISURATE SULLE ROTTE VERE (14/8), non immaginate:
 * · `projects.ts`      → PATCH/DELETE `/:id`, POST `/:id/trash|restore|duplicate`
 * · `collaboration.ts` → POST `/projects/:projectId/links|comments|versions`
 * · `social.ts`        → POST/DELETE `/publish/:projectId` e `/like/:projectId`
 * · `quality.ts`       → POST `/:id`  (`:id` è il progetto, non un giudizio)
 * · `team.ts`          → POST `/board/:projectId`, POST `/:projectId/members`,
 *                        DELETE `/:projectId/members/:userId`
 * · `mcp.ts`           → `/projects/:id`, `/projects/:id/duplica|commands…`
 * · `admin.ts`         → `/templates/:projectId`, `/manage-templates/:projectId`
 *
 * Fuori restano di proposito `boards`, `brand`, `folders`, `planners`,
 * `planner-styles`, `tickets`, `roadmap`: là `demo` può essere il nome che si
 * è scelto una persona.
 *
 * ⚠️ E FUORI RESTA ANCHE `POST /api/team/invito/:token`, che è la ragione
 * per cui questi schemi sono ESATTI invece di «il segmento dopo `team`».
 * Un invito è un token opaco: se qualcuno ne genera uno che vale `demo`,
 * quell'invito deve funzionare come tutti gli altri. Uno schema generico
 * l'avrebbe rifiutato, e il guasto sarebbe stato «alcuni inviti non vanno»
 * — cioè invisibile finché non capita a qualcuno.
 */
const POSIZIONI_ID_PROGETTO: readonly (readonly (string | null)[])[] = [
  ["api", "projects", null, "*"],
  ["api", "collaboration", "projects", null, "*"],
  ["api", "social", "publish", null],
  ["api", "social", "like", null],
  ["api", "quality", null],
  ["api", "team", "board", null],
  ["api", "team", null, "members", "*"],
  ["api", "mcp", "projects", null, "*"],
  ["api", "admin", "templates", null],
  ["api", "admin", "manage-templates", null],
];

/** Un segmento qualunque dentro uno schema: un id di bacheca, di scheda… */
const QUALUNQUE = "*";

/**
 * Le rotte che portano un id NEL CORPO, con il **nome del campo** che conta.
 *
 * ── ⚠️ PER ROTTA E PER CAMPO, NON PER PREFISSO ──
 * La prima stesura guardava «qualunque cosa sotto `/api/boards`» e cercava un
 * `projectId` ovunque. Due difetti in una riga: rifiutava `POST /api/boards`
 * e `PATCH /api/boards/:id` — creare o rinominare una bacheca — se per caso
 * il JSON conteneva la parola `demo` in un campo che non c'entra (il titolo
 * di una scheda, per dire); e non guardava affatto il campo giusto delle
 * rotte che contano davvero.
 * ⚠️ E le rotte delle bacheche sono **in italiano**: `/carte`, non `/cards`.
 * Una matrice scritta a memoria le mancava tutte, restando verde.
 */
export const CORPI_DA_GUARDARE: readonly {
  metodo: string;
  schema: readonly string[];
  campo: string;
}[] = [
  { metodo: "POST", schema: ["api", "notes"], campo: "projectId" },
  { metodo: "POST", schema: ["api", "boards", QUALUNQUE, "carte"], campo: "projectId" },
  {
    metodo: "PATCH",
    schema: ["api", "boards", QUALUNQUE, "carte", QUALUNQUE, "corpo"],
    campo: "projectId",
  },
  // ⚠️ Qui il campo non è un progetto ma un MODELLO, e va guardato lo stesso:
  // questa rotta COPIA il modello in un progetto nuovo di chi chiede. Con
  // `templateId: "demo"` avrebbe cercato di duplicare un progetto che non
  // esiste — e il giorno che esistesse, l'avrebbe duplicato davvero.
  { metodo: "POST", schema: ["api", "projects", "from-template"], campo: "templateId" },
  // ⚠️ IL LOG PORTA IL PROGETTO NEL CORPO, e nessuno lo guardava. Il client
  // ormai non spedisce piu' niente senza progetto attivo, ma quella e' una
  // guardia nel BROWSER: `curl -X POST /api/activity -d '{"targetId":"demo"}'`
  // sarebbe passato dritto, e la cronologia del progetto che non esiste si
  // sarebbe riempita da fuori.
  { metodo: "POST", schema: ["api", "activity"], campo: "targetId" },
];

const combacia = (
  segmenti: readonly string[],
  schema: readonly (string | null)[],
): boolean => {
  const aperto = schema[schema.length - 1] === "*";
  const fisso = aperto ? schema.slice(0, -1) : schema;
  if (aperto ? segmenti.length < fisso.length : segmenti.length !== fisso.length) {
    return false;
  }
  return fisso.every((atteso, i) =>
    atteso === null ? segmenti[i] === ID_PROGETTO_DEMO : segmenti[i] === atteso,
  );
};

/**
 * true se questo indirizzo, con questo metodo, sta scrivendo sul progetto demo.
 * Le richieste di sola lettura non passano di qui: il progetto demo non esiste,
 * quindi una GET si prende già il suo 401/404 dalla rotta.
 */
export const scritturaSulProgettoDemo = (
  metodo: string,
  percorso: string,
): boolean => {
  if (!MUTAZIONI.has(metodo.toUpperCase())) return false;
  const segmenti = percorso.split("/").filter(Boolean).map(decodi);
  return POSIZIONI_ID_PROGETTO.some((schema) => combacia(segmenti, schema));
};

/**
 * Il nome del campo da guardare nel corpo di questa richiesta, o `null` se
 * questa rotta non ne ha uno.
 */
export const campoDaGuardareNelCorpo = (
  metodo: string,
  percorso: string,
): string | null => {
  if (!MUTAZIONI.has(metodo.toUpperCase())) return null;
  const segmenti = percorso.split("/").filter(Boolean).map(decodi);
  const voce = CORPI_DA_GUARDARE.find(
    (v) =>
      v.metodo === metodo.toUpperCase() &&
      v.schema.length === segmenti.length &&
      v.schema.every((a, i) => a === QUALUNQUE || a === segmenti[i]),
  );
  return voce?.campo ?? null;
};

/**
 * true se il campo indicato di questo corpo nomina la demo.
 *
 * ⚠️ SI GUARDA **QUEL** CAMPO, non «il corpo». Una scheda di bacheca
 * intitolata «demo», o una nota che parla della demo, non devono essere
 * rifiutate: la parola non è il riferimento.
 */
export const corpoNominaLaDemo = (corpo: unknown, campo: string): boolean =>
  typeof corpo === "object" &&
  corpo !== null &&
  (corpo as Record<string, unknown>)[campo] === ID_PROGETTO_DEMO;
