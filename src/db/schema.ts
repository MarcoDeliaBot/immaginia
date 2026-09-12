import { relations, sql } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import {
  boolean,
  timestamp,
  pgTable,
  text,
  primaryKey,
  integer,
  index,
  uniqueIndex,
  bigserial,
} from "drizzle-orm/pg-core"
import type { AdapterAccountType } from "next-auth/adapters"
 
export const users = pgTable(
  "user",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name"),
    email: text("email").notNull(),
    emailVerified: timestamp("emailVerified", { mode: "date" }),
    image: text("image"),
    password: text("password"),
  },
  (user) => ({
    emailUnique: uniqueIndex("user_email_unique").on(sql`lower(${user.email})`),
  }),
);

export const usersRelations = relations(users, ({ many }) => ({
  projects: many(projects),
}));

export const accounts = pgTable(
  "account",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => ({
    compoundKey: primaryKey({
      columns: [account.provider, account.providerAccountId],
    }),
  })
)
 
export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
})
 
export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (verificationToken) => ({
    compositePk: primaryKey({
      columns: [verificationToken.identifier, verificationToken.token],
    }),
  })
)
 
export const authenticators = pgTable(
  "authenticator",
  {
    credentialID: text("credentialID").notNull().unique(),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    providerAccountId: text("providerAccountId").notNull(),
    credentialPublicKey: text("credentialPublicKey").notNull(),
    counter: integer("counter").notNull(),
    credentialDeviceType: text("credentialDeviceType").notNull(),
    credentialBackedUp: boolean("credentialBackedUp").notNull(),
    transports: text("transports"),
  },
  (authenticator) => ({
    compositePK: primaryKey({
      columns: [authenticator.userId, authenticator.credentialID],
    }),
  })
)

export const projects = pgTable("project", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, {
      onDelete: "cascade",
    }),
  json: text("json").notNull(),
  height: integer("height").notNull(),
  width: integer("width").notNull(),
  thumbnailUrl: text("thumbnailUrl"),
  isTemplate: boolean("isTemplate"),
  isPro: boolean("isPro"),
  // Dashboard V2 (Fase 1-2 del percorso in docs/ANALISI-CANVA-2026.md)
  archived: boolean("archived").notNull().default(false),
  folderId: text("folderId"),
  // Voce 242: le note leggibili della persona — da /genera-immagini portano
  // i dettagli della generazione. Testo libero della persona, non un log.
  note: text("note"),
  starred: boolean("starred").notNull().default(false),
  deletedAt: timestamp("deletedAt", { mode: "date" }),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull(),
});

// Cartelle progetti (Fase 2; la tabella nasce già con la migrazione Fase 1)
export const folders = pgTable("folder", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId").notNull(),
  name: text("name").notNull(),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
});

export const projectsRelations = relations(projects, ({ one }) => ({
  user: one(users, {
    fields: [projects.userId],
    references: [users.id],
  }),
}));

export const projectsInsertSchema = createInsertSchema(projects);

export const subscriptions = pgTable("subscription", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId")
    .notNull()
    .references(() => users.id, {
      onDelete: "cascade"
    }),
  subscriptionId: text("subscriptionId").notNull(),
  customerId: text("customerId").notNull(),
  priceId: text("priceId").notNull(),
  status: text("status").notNull(),
  currentPeriodEnd: timestamp("currentPeriodEnd", { mode: "date" }),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull(),
});

// ── Feedback dal prodotto (Marco 18-19/7): suggerimenti e segnalazioni ──
export const feedback = pgTable("feedback", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId"),
  email: text("email"),
  message: text("message").notNull(),
  page: text("page"),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
});

// Centro assistenza: ogni richiesta ha uno stato tracciabile e un thread
// bidirezionale. Il feedback storico resta intatto e può puntare al ticket
// tramite source/refId, senza migrazioni distruttive.
export const tickets = pgTable("ticket", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId"),
  email: text("email"),
  subject: text("subject").notNull(),
  category: text("category").notNull().default("altro"),
  status: text("status").notNull().default("aperto"),
  priority: text("priority").notNull().default("media"),
  assigneeId: text("assigneeId"),
  source: text("source").notNull().default("supporto"),
  refId: text("refId"),
  // Prototipo roadmap-da-ticket (Marco 23/7): un admin può promuovere un ticket
  // (di norma un "suggerimento") sulla roadmap PUBBLICA. Viene mostrato solo il
  // subject approvato, mai l'utente. Le regole di voto e moderazione stanno in
  // `lib/roadmap-voti.ts` dal 2/8 (voce 8): un account un voto, il voto ordina e
  // non promuove, e senza titolo pubblico non si pubblica.
  roadmapPublic: boolean("roadmapPublic").notNull().default(false),
  roadmapStatus: text("roadmapStatus"),
  // Il titolo PUBBLICO, riscritto dall'admin (2/8, voce 8). Non e' il subject:
  // quello l'ha scritto un utente e finirebbe sul sito cosi' com'e'.
  roadmapTitolo: text("roadmapTitolo"),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  index("ticket_user_idx").on(table.userId, table.updatedAt),
  index("ticket_queue_idx").on(table.status, table.priority, table.updatedAt),
  uniqueIndex("ticket_source_unique").on(table.source, table.refId),
]);

export const ticketMessages = pgTable("ticket_message", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  ticketId: text("ticketId").notNull(),
  authorId: text("authorId"),
  fromAdmin: boolean("fromAdmin").notNull().default(false),
  text: text("text").notNull(),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  // Dichiarate l'8/8: non perche' una query drizzle le legga — su questa
  // tabella non ce n'e' nessuna, si usa SQL grezzo — ma perche' e' l'unico modo
  // di renderle visibili al controllo `rete-di-sicurezza-schema`, che confronta
  // proprio questo file con `ensure-product-tables.ts`. Una colonna fuori da
  // qui non la sorveglia nessuno.
  bozza: boolean("bozza").notNull().default(false),
  bozzaDi: text("bozzaDi"),
}, (table) => [
  index("ticket_message_idx").on(table.ticketId, table.createdAt),
]);

// Collaborazione asincrona privata: link revocabili/scadenti, commenti
// appuntati al canvas, stato di approvazione e versioni recuperabili.
export const projectShareLinks = pgTable("project_share_link", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  projectId: text("projectId").notNull(),
  userId: text("userId").notNull(),
  tokenHash: text("tokenHash").notNull().unique(),
  role: text("role").notNull().default("commenter"),
  expiresAt: timestamp("expiresAt", { mode: "date" }).notNull(),
  revokedAt: timestamp("revokedAt", { mode: "date" }),
  // Voce 248 (tranche 1): l'ultimo uso del link, per il pannello del
  // proprietario («non usato da 3 mesi» → spegnilo). Colonna additiva con
  // default nullo, nessun backfill: si torna indietro con DROP COLUMN.
  lastUsedAt: timestamp("lastUsedAt", { mode: "date" }),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  index("project_share_project_idx").on(table.projectId, table.createdAt),
]);

export const reviewComments = pgTable("review_comment", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  projectId: text("projectId").notNull(),
  shareId: text("shareId").notNull(),
  authorId: text("authorId"),
  guestName: text("guestName"),
  text: text("text").notNull(),
  x: integer("x"), // coordinate normalizzate 0..10000
  y: integer("y"),
  // ── VOCE 268: l'ancora ad AREA ── w e h sono la larghezza e l'altezza del
  // rettangolo nella STESSA scala di x/y (0..10000). `null` = ancora a punto,
  // com'era prima: le annotazioni vecchie restano punti senza toccarle.
  w: integer("w"),
  h: integer("h"),
  // Le RISPOSTE (voce 268): il commento-risposta punta al commento radice del
  // filone. `null` = commento di primo livello.
  parentCommentId: text("parentCommentId"),
  pageId: text("pageId"),
  elementId: text("elementId"),
  status: text("status").notNull().default("open"),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  index("review_comment_project_idx").on(table.projectId, table.createdAt),
]);

export const projectReviewStates = pgTable("project_review_state", {
  projectId: text("projectId").primaryKey(),
  status: text("status").notNull().default("draft"),
  actorName: text("actorName"),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
});

export const ticketEvents = pgTable("ticket_event", {
  seq: bigserial("seq", { mode: "number" }).primaryKey(),
  ticketId: text("ticketId").notNull(),
  tipo: text("tipo").notNull(),
  actorId: text("actorId"),
  motivo: text("motivo"),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  index("ticket_event_ticket_idx").on(table.ticketId, table.seq),
]);

export const ticketFeedback = pgTable("ticket_feedback", {
  ticketId: text("ticketId").primaryKey(),
  userId: text("userId").notNull(),
  voto: text("voto"),
  commento: text("commento"),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  index("ticket_feedback_user_idx").on(table.userId, table.createdAt),
]);

export const projectVersions = pgTable("project_version", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  projectId: text("projectId").notNull(),
  userId: text("userId").notNull(),
  name: text("name").notNull(),
  json: text("json").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  thumbnailUrl: text("thumbnailUrl"),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  index("project_version_idx").on(table.projectId, table.createdAt),
]);

// Collaborazione simultanea (voce 134, tappa A): la storia delle operazioni
// per progetto. `seq` del database è il cursore di sincronizzazione del
// sondaggio; `id` è l'id dell'operazione, unico, così rimandarla dopo una
// riconnessione non duplica mai (ON CONFLICT DO NOTHING). ⚠️ La rotta che
// legge risponde SOLO le operazioni dopo il cursore dichiarato, mai il
// disegno intero: è la lezione della quota egress del 26/7.
export const projectOps = pgTable("project_ops", {
  seq: bigserial("seq", { mode: "number" }).primaryKey(),
  id: text("id").notNull().unique(),
  projectId: text("projectId").notNull(),
  autore: text("autore").notNull(),
  clock: integer("clock").notNull(),
  oggetto: text("oggetto").notNull(),
  campo: text("campo").notNull(),
  valore: text("valore").notNull(), // JSON serializzato
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  index("project_ops_project_idx").on(table.projectId, table.seq),
]);

// La presenza della tappa A: chi ha sondato negli ultimi 10 secondi «c'è».
// Una riga per (progetto, utente), aggiornata a ogni giro di sondaggio.
export const projectPresence = pgTable("project_presence", {
  projectId: text("projectId").notNull(),
  userId: text("userId").notNull(),
  nome: text("nome").notNull().default(""),
  lastSeenAt: timestamp("lastSeenAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  primaryKey({ columns: [table.projectId, table.userId] }),
]);

// Guardrail social: blocco/silenzia e segnalazioni su profili/design.
export const userSafety = pgTable("user_safety", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("userId").notNull(),
  targetUserId: text("targetUserId").notNull(),
  kind: text("kind").notNull(), // block | mute
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("user_safety_unique").on(table.userId, table.targetUserId, table.kind),
  index("user_safety_target_idx").on(table.targetUserId, table.kind),
]);

export const socialReports = pgTable("social_report", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  reporterId: text("reporterId").notNull(),
  targetType: text("targetType").notNull(), // profile | design
  targetId: text("targetId").notNull(),
  reason: text("reason").notNull(),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("social_report_unique").on(table.reporterId, table.targetType, table.targetId),
  index("social_report_target_idx").on(table.targetType, table.targetId),
]);

// ── Log attività: chi fa cosa, con orario (Marco 18-19/7) ──
export const activityLog = pgTable("activity_log", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId").notNull(),
  action: text("action").notNull(),
  targetId: text("targetId"),
  meta: text("meta"),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
});

// ── IMMAGINIA SOCIAL — Fase S1 (20/7): SNAPSHOT pubblico di un progetto.
// "Pubblica" congela titolo/anteprima/json in questa tabella; il progetto
// vero resta PRIVATO e modificabile (ripubblichi quando vuoi). Un solo
// snapshot per progetto (projectId UNICO → upsert). I contatori like/uso
// nascono a 0: pronti per S2/S3 senza altra migrazione. Tabella NUOVA →
// sicura nello schema drizzle (nessuna SELECT esistente da rompere).
export const publicDesigns = pgTable("public_design", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  projectId: text("projectId").notNull().unique(),
  userId: text("userId").notNull(),
  title: text("title").notNull(),
  thumbnailUrl: text("thumbnailUrl"),
  json: text("json").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  likeCount: integer("likeCount").notNull().default(0),
  useCount: integer("useCount").notNull().default(0),
  // Fase S4 (rifinitura 20/7): HASHTAG scritti dall'autore, come stringa JSON
  // di tag (es. ["concerto","estate"]). Colonna aggiunta dalla migrate v14.
  tags: text("tags"),
  publishedAt: timestamp("publishedAt", { mode: "date" }).notNull().defaultNow(),
});

// ── IMMAGINIA SOCIAL — Fase S2 (20/7): "mi piace" su un design pubblico.
// Una riga per (utente, progetto); UNICO così un like non si conta due volte.
// Il conteggio vive denormalizzato su public_design.likeCount, ricalcolato
// dal vero a ogni toggle (niente deriva). Tabella NUOVA → sicura in schema.
export const designLikes = pgTable("design_like", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId").notNull(),
  projectId: text("projectId").notNull(),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("design_like_unique").on(table.userId, table.projectId),
  index("design_like_project_idx").on(table.projectId),
]);

// ── IMMAGINIA SOCIAL — Fase S2 (20/7): "segui" alla Instagram (libero, senza
// accettazione). Una riga = follower segue following; UNICO sulla coppia.
// I contatori si calcolano col COUNT vero (nessuna colonna denormalizzata).
export const follows = pgTable("follow", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  followerId: text("followerId").notNull(),
  followingId: text("followingId").notNull(),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("follow_unique").on(table.followerId, table.followingId),
  index("follow_following_idx").on(table.followingId),
  index("follow_follower_idx").on(table.followerId),
]);

// ── IMMAGINIA SOCIAL — Fase S2 (20/7): AMICIZIA (alla Facebook, con
// accettazione). Chi invia = requester, chi riceve = addressee; stato
// "pending" → "accepted". Una sola relazione per coppia (controllo nelle 2
// direzioni lato API). È la base per i futuri messaggi privati.
export const friendships = pgTable("friendship", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  requesterId: text("requesterId").notNull(),
  addresseeId: text("addresseeId").notNull(),
  status: text("status").notNull().default("pending"), // pending | accepted
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("friendship_pair").on(table.requesterId, table.addresseeId),
  index("friendship_addressee_idx").on(table.addresseeId, table.status),
]);

// ── IMMAGINIA SOCIAL — Fase S3 (20/7): COMMENTI sotto un design pubblico +
// SEGNALAZIONI. design_comment = un commento (designId = id del public_design).
// comment_report = una segnalazione (utente × commento, UNICA) → alimenta la
// coda di moderazione in /admin. Cancellazione: autore (dal design) o admin.
export const designComments = pgTable("design_comment", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  designId: text("designId").notNull(),
  userId: text("userId").notNull(),
  text: text("text").notNull(),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  index("design_comment_idx").on(table.designId, table.createdAt),
]);

export const commentReports = pgTable("comment_report", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  commentId: text("commentId").notNull(),
  userId: text("userId").notNull(),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("comment_report_unique").on(table.commentId, table.userId),
]);

// ── IMMAGINIA SOCIAL — Fase S4 (20/7): NOTIFICHE (la campanella). Una riga =
// una cosa successa a TE (userId = destinatario): qualcuno ti segue, mette mi
// piace, commenta, ti chiede/accetta l'amicizia. actorId = chi l'ha fatta,
// targetId = dove porta il click (designId per like/commento; per follow/amici
// si usa l'handle dell'actor via JOIN), meta = extra (titolo/testo). read =
// già vista. Tabella NUOVA → sicura nello schema drizzle. Le notifiche si
// inseriscono "fire-and-forget": se falliscono NON rompono l'azione vera.
export const notifications = pgTable("notification", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId").notNull(),
  type: text("type").notNull(), // follow | like | comment | friend_request | friend_accept | support_reply
  actorId: text("actorId"),
  targetId: text("targetId"),
  meta: text("meta"),
  read: boolean("read").notNull().default(false),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  index("notification_idx").on(table.userId, table.createdAt),
]);

// ── IMMAGINIA SOCIAL — Fase S4 (20/7): RACCOLTE alla Pinterest. Una raccolta
// (board) è PERSONALE e privata: l'utente ci salva i design pubblici altrui.
// collection_item = un design dentro una raccolta (coppia UNICA via indice).
export const collections = pgTable("collection", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId").notNull(),
  name: text("name").notNull(),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  index("collection_user_idx").on(table.userId),
]);

export const collectionItems = pgTable("collection_item", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  collectionId: text("collectionId").notNull(),
  designId: text("designId").notNull(), // id del public_design
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("collection_item_unique").on(table.collectionId, table.designId),
]);

// ── IMMAGINIA SOCIAL — Fase S4 (20/7): MESSAGGI PRIVATI, SOLO tra AMICI
// (friendship accepted — il controllo vive nell'API). read = letto dal
// destinatario (per il badge non letti). Tabella NUOVA → sicura nello schema.
export const messages = pgTable("message", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  senderId: text("senderId").notNull(),
  recipientId: text("recipientId").notNull(),
  text: text("text").notNull(),
  read: boolean("read").notNull().default(false),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  index("message_recipient_idx").on(table.recipientId, table.createdAt),
  index("message_sender_idx").on(table.senderId, table.createdAt),
]);

// ── VOCE 36 (13/8): RICHIESTA DI CONTATTO — chi cerca scrive a chi crea.
// NON e' un messaggio: e' una domanda che il destinatario accetta o rifiuta, e
// solo dopo il si' nasce la conversazione (che vive nella tabella `message`
// qui sopra, con il permesso allargato in `social-messages.ts`).
// · `impronta` = motivo + testo normalizzato: serve a riconoscere lo stesso
//   volantino spedito a persone diverse, che una coppia sola non vedrebbe mai.
// · `letta` e' il pallino, NON la decisione: «vista» e «decisa» restano due
//   cose diverse.
// ⚠️ Nessuna colonna qui dentro contiene un indirizzo di posta, e non deve
// averla mai: il canale esiste proprio per non farne circolare.
// Tabella NUOVA → sicura nello schema drizzle.
export const richiesteContatto = pgTable("richiesta_contatto", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  mittenteId: text("mittenteId").notNull(),
  destinatarioId: text("destinatarioId").notNull(),
  motivo: text("motivo").notNull(),
  messaggio: text("messaggio").notNull(),
  stato: text("stato").notNull().default("in_attesa"), // in_attesa | accettata | rifiutata | ritirata
  letta: boolean("letta").notNull().default(false),
  impronta: text("impronta").notNull(),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  index("richiesta_contatto_destinatario_idx").on(table.destinatarioId, table.createdAt),
  index("richiesta_contatto_mittente_idx").on(table.mittenteId, table.createdAt),
  index("richiesta_contatto_impronta_idx").on(table.mittenteId, table.impronta),
  // ── ⚠️ L'ARBITRO DELLA CONCORRENZA, E PRIMA NON ERA QUI ────────────────────
  //
  // «Una sola richiesta APERTA per coppia, anche quando due chiamate arrivano
  // nello stesso istante»: il controllo applicativo le vede tutte e due libere,
  // e a fermare la seconda è questo indice. `contatti-store.ts` gli attribuisce
  // quella garanzia per iscritto.
  //
  // L'indice esisteva nella migrazione dell'admin (v61) e nel bootstrap a
  // runtime, ma NON qui. Finché le tabelle nascono da quelle due strade la
  // protezione c'è; ma questo file è la sorgente da cui si generano le
  // migrazioni, e una migrazione generata da qui non l'avrebbe creato. La
  // protezione sarebbe sparita senza che una riga di codice cambiasse, e
  // nessuna prova guardava quella deriva.
  //
  // ⚠️ `where` è tutta la definizione: senza, il vincolo varrebbe su TUTTE le
  // righe e dopo un rifiuto non si potrebbe più riscrivere a quella persona,
  // mai. Con il `where` vale solo sulle richieste ancora aperte.
  uniqueIndex("richiesta_contatto_aperta_unica")
    .on(table.mittenteId, table.destinatarioId)
    .where(sql`"stato" = 'in_attesa'`),
]);

// ── Note di progetto (Marco 19/7): il taccuino delle richieste del
// cliente ("lo vuole quadrato", "cambiare lo sfondo"). ESTERNE al design:
// non stanno sul foglio, non vanno negli export, sopravvivono coi progetti.
// Tabella creata dalla migrate admin (IF NOT EXISTS); qui nello schema è
// sicura perché è NUOVA (nessuna SELECT esistente da rompere).
export const projectNotes = pgTable("project_note", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  projectId: text("projectId").notNull(),
  userId: text("userId").notNull(),
  text: text("text").notNull(),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  index("project_note_idx").on(table.userId, table.projectId, table.createdAt),
]);

// ── MCP locale privacy-first (21/7): il token grezzo viene mostrato una sola
// volta e NON entra mai nel DB; qui vive soltanto SHA-256 + prefisso leggibile.
// Il trasporto MCP è stdio locale: il PAT autentica esclusivamente le chiamate
// HTTPS dal bridge verso Immaginia, con scope minimi e scadenza obbligatoria.
export const apiTokens = pgTable("api_token", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId").notNull(),
  name: text("name").notNull(),
  prefix: text("prefix").notNull(),
  tokenHash: text("tokenHash").notNull(),
  scopes: text("scopes").notNull(),
  expiresAt: timestamp("expiresAt", { mode: "date" }).notNull(),
  lastUsedAt: timestamp("lastUsedAt", { mode: "date" }),
  revokedAt: timestamp("revokedAt", { mode: "date" }),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  index("api_token_user_idx").on(table.userId, table.createdAt),
  uniqueIndex("api_token_hash_unique").on(table.tokenHash),
]);

// L'MCP non manipola JSON Fabric nel server. Accoda lo stesso batch V1 che
// l'editor aperto reclama ed esegue localmente tramite executeCommands().
export const projectCommandQueue = pgTable("project_command_queue", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  projectId: text("projectId").notNull(),
  userId: text("userId").notNull(),
  tokenId: text("tokenId"),
  batch: text("batch").notNull(),
  status: text("status").notNull().default("pending"),
  result: text("result"),
  claimedBy: text("claimedBy"),
  attempts: integer("attempts").notNull().default(0),
  claimedAt: timestamp("claimedAt", { mode: "date" }),
  completedAt: timestamp("completedAt", { mode: "date" }),
  expiresAt: timestamp("expiresAt", { mode: "date" }).notNull(),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  index("project_command_pending_idx").on(
    table.userId,
    table.projectId,
    table.status,
    table.createdAt,
  ),
  index("project_command_token_idx").on(table.tokenId, table.createdAt),
]);

// ═════════════════════════════════════════════════════════════════════════════
// OAUTH 2.1 PER IL SERVER MCP REMOTO (2/8)
// ═════════════════════════════════════════════════════════════════════════════
//
// Serve perché la schermata «Crea app» di ChatGPT non ha un posto dove
// incollare un PAT: offre OAuth, «nessuna autenticazione» o mista. Il PAT resta
// e non cambia — lo usano il server MCP locale e i client già configurati — ma
// accanto nasce un secondo modo di presentarsi.
//
// ⚠️ TRE TABELLE E NON UNA, PERCHÉ TRE COSE DIVERSE.
// Un client è chi chiede, un codice è un biglietto che vale un minuto, un token
// è un permesso che dura. Metterli insieme avrebbe voluto dire una tabella con
// metà colonne nulle e nessun vincolo che significhi qualcosa.

/**
 * I client registrati. Nascono da soli, via Dynamic Client Registration: è la
 * ragione per cui esiste questa tabella invece di una costante nel codice.
 *
 * ⚠️ `redirectUris` è l'unica difesa contro il furto del codice, e vive QUI.
 * Non si convalida contro un elenco scritto a mano nel sorgente — la redirect
 * di ChatGPT non è documentata pubblicamente e indovinarla sarebbe la classica
 * regola che sembra severa e non protegge niente. Si convalida contro quello
 * che il client ha dichiarato **quando si è registrato**, carattere per
 * carattere.
 */
export const oauthClients = pgTable("oauth_client", {
  // È il `client_id` vero, non una chiave interna: esce nel protocollo.
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  // Nullo per i client pubblici (PKCE senza segreto), che è il caso di ChatGPT
  // e in generale di chiunque giri in un browser. Mai il segreto in chiaro.
  secretHash: text("secretHash"),
  // JSON: un array di stringhe. Il confronto è esatto, quindi non serve
  // nessuna struttura più ricca — e una colonna per URI avrebbe imposto un
  // tetto arbitrario a quante ne può dichiarare un client.
  redirectUris: text("redirectUris").notNull(),
  // Gli ambiti che il client ha dichiarato di volere alla registrazione. Il
  // tetto vero resta `AMBITI_OAUTH`: questa colonna non può allargarlo.
  scopes: text("scopes").notNull(),
  tokenEndpointAuthMethod: text("tokenEndpointAuthMethod").notNull().default("none"),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  lastUsedAt: timestamp("lastUsedAt", { mode: "date" }),
}, (table) => [
  index("oauth_client_created_idx").on(table.createdAt),
]);

/**
 * I codici di autorizzazione. Vivono un minuto e si spendono una volta sola.
 *
 * ⚠️ `usedAt` NON È UN DETTAGLIO CONTABILE.
 * Il codice non si cancella quando viene speso: si **marca**. Un codice
 * cancellato e un codice mai esistito danno lo stesso errore, e quindi un
 * riuso resta invisibile. Marcandolo, il secondo tentativo si riconosce — e
 * quando succede l'unica risposta corretta è revocare tutto ciò che è nato da
 * quel codice, perché delle due copie in giro non si sa quale sia la ladra.
 */
export const oauthCodes = pgTable("oauth_code", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  // Solo l'impronta: chi legge il database non ottiene un codice spendibile.
  codeHash: text("codeHash").notNull(),
  clientId: text("clientId").notNull(),
  userId: text("userId").notNull(),
  // Si memorizza la redirect **usata nella richiesta**, non solo quelle
  // registrate: RFC 6749 §4.1.3 impone che quella dello scambio sia identica a
  // quella dell'autorizzazione, e senza questa colonna non ci sarebbe niente
  // con cui confrontarla.
  redirectUri: text("redirectUri").notNull(),
  scopes: text("scopes").notNull(),
  codeChallenge: text("codeChallenge").notNull(),
  codeChallengeMethod: text("codeChallengeMethod").notNull(),
  // Il destinatario dichiarato (RFC 8707), per legare il token a questo server.
  resource: text("resource"),
  expiresAt: timestamp("expiresAt", { mode: "date" }).notNull(),
  usedAt: timestamp("usedAt", { mode: "date" }),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("oauth_code_hash_unique").on(table.codeHash),
  index("oauth_code_expiry_idx").on(table.expiresAt),
]);

/**
 * Access token e refresh token, nella stessa tabella e con `kind` a
 * distinguerli.
 *
 * ⚠️ INSIEME PERCHÉ LA REVOCA È UNA SOLA DOMANDA.
 * «Togli tutto a questo client per questo utente» deve essere una condizione
 * sola. Con due tabelle sarebbero due, e il giorno in cui qualcuno ne aggiorna
 * una e dimentica l'altra resta in giro un refresh token che ricrea l'accesso
 * appena revocato — un difetto che nessun test scrive da solo.
 *
 * `codeId` tiene la provenienza: serve esattamente al caso del riuso del
 * codice, quando bisogna spegnere tutto ciò che è nato da lì.
 */
export const oauthTokens = pgTable("oauth_token", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  kind: text("kind").notNull(),
  tokenHash: text("tokenHash").notNull(),
  clientId: text("clientId").notNull(),
  userId: text("userId").notNull(),
  scopes: text("scopes").notNull(),
  resource: text("resource"),
  codeId: text("codeId"),
  // La catena della rotazione: ogni refresh usato punta a quello che l'ha
  // sostituito. Serve a riconoscere il riuso di un refresh già ruotato.
  replacedBy: text("replacedBy"),
  expiresAt: timestamp("expiresAt", { mode: "date" }).notNull(),
  revokedAt: timestamp("revokedAt", { mode: "date" }),
  lastUsedAt: timestamp("lastUsedAt", { mode: "date" }),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("oauth_token_hash_unique").on(table.tokenHash),
  index("oauth_token_owner_idx").on(table.userId, table.clientId, table.kind),
  index("oauth_token_code_idx").on(table.codeId),
  index("oauth_token_expiry_idx").on(table.expiresAt),
]);

// Telemetria prodotto privacy-first (24/7): nessun IP, email o contenuto del
// canvas. Conserva soltanto eventi allowlist, identità pseudonime/sessione,
// posizione/versione del ranking e proprietà numeriche o categoriche limitate.
// È la base misurabile per attivazione, retention e qualità del feed.
export const productEvents = pgTable("product_event", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId"),
  anonymousId: text("anonymousId"),
  sessionId: text("sessionId").notNull(),
  name: text("name").notNull(),
  entityType: text("entityType"),
  entityId: text("entityId"),
  source: text("source"),
  rankingVersion: text("rankingVersion"),
  position: integer("position"),
  properties: text("properties"),
  occurredAt: timestamp("occurredAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  index("product_event_name_time_idx").on(table.name, table.occurredAt),
  index("product_event_user_time_idx").on(table.userId, table.occurredAt),
  index("product_event_anon_time_idx").on(table.anonymousId, table.occurredAt),
  index("product_event_entity_time_idx").on(
    table.entityType,
    table.entityId,
    table.occurredAt,
  ),
]);

// ─────────────────────────────────────────────────────────────────────────────
// BRAND KIT (28/7, blocco 1c): logo, colori, caratteri e contatti riusabili.
// Una riga per persona — `userId` e' la chiave. Il multi-brand (un'agenzia con
// dieci clienti) resta possibile: diventare `(userId, kitId)` e' una
// migrazione, non una riscrittura.
// I colori stanno come JSON in una colonna testo: sono al massimo otto, non si
// interrogano mai singolarmente, e una tabella figlia per otto stringhe
// sarebbe una join in piu' a ogni apertura dell'editor.
// ─────────────────────────────────────────────────────────────────────────────
// ── PIÙ DI UN KIT A TESTA (v26, 30/7) ──
// Nasceva con `userId` come chiave primaria: una riga per persona, per
// costruzione. Adesso la chiave è `id` e `userId` è un campo di ricerca con il
// suo indice; `attivo` dice quale vince quando l'editor chiede «i colori del
// brand» — senza, con più kit la risposta sarebbe «uno a caso».
export const brandKit = pgTable("brand_kit", {
  id: text("id").primaryKey(),
  userId: text("userId").notNull(),
  attivo: boolean("attivo").notNull().default(false),
  name: text("name").notNull().default(""),
  logoUrl: text("logoUrl"),
  colors: text("colors").notNull().default("[]"),
  fontHeading: text("fontHeading"),
  fontBody: text("fontBody"),
  contactEmail: text("contactEmail"),
  contactPhone: text("contactPhone"),
  contactSite: text("contactSite"),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
});

// Stili personali del Planner sincronizzati con l'account. Lo snapshot resta
// testo JSON perché viene sempre letto e scritto per intero, dopo la
// normalizzazione del parser Planner; scomporlo in decine di colonne renderebbe
// ogni evoluzione grafica una migrazione.
export const plannerStyles = pgTable(
  "planner_style",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    revision: integer("revision").notNull().default(1),
    style: text("style").notNull(),
    sourcePublicationId: text("sourcePublicationId"),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => ({
    userUpdatedIdx: index("planner_style_user_updated_idx").on(
      table.userId,
      table.updatedAt,
    ),
  }),
);

// La community legge una COPIA del tema pubblicato, non la riga privata. In
// questo modo continuare a lavorare sul proprio stile non cambia ciò che altre
// persone vedono o copiano finché l'autore non pubblica di nuovo.
export const plannerStylePublications = pgTable(
  "planner_style_publication",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    sourceStyleId: text("sourceStyleId")
      .notNull()
      .references(() => plannerStyles.id, { onDelete: "cascade" }),
    authorId: text("authorId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    // La licenza DICHIARATA dall'autore: una preferenza d'uso, non un contratto.
    // Il patto legale vero è materia delle voci 129/130 e non si inventa qui;
    // il silenzio si dichiara («non-dichiarata») invece di essere interpretato.
    license: text("license").notNull().default("non-dichiarata"),
    style: text("style").notNull(),
    snapshotRevision: integer("snapshotRevision").notNull(),
    revision: integer("revision").notNull().default(1),
    copyCount: integer("copyCount").notNull().default(0),
    favoriteCount: integer("favoriteCount").notNull().default(0),
    publishedAt: timestamp("publishedAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
    withdrawnAt: timestamp("withdrawnAt", { mode: "date" }),
  },
  (table) => ({
    sourceUnique: uniqueIndex("planner_style_publication_source_idx").on(
      table.sourceStyleId,
    ),
    galleryIdx: index("planner_style_publication_gallery_idx").on(
      table.withdrawnAt,
      table.publishedAt,
    ),
  }),
);

// Registro idempotente delle persone che hanno copiato una pubblicazione.
// La copia privata puo essere cancellata e ricreata, ma il contatore pubblico
// aumenta una sola volta per coppia pubblicazione/account.
export const plannerStylePublicationCopies = pgTable(
  "planner_style_publication_copy",
  {
    publicationId: text("publicationId")
      .notNull()
      .references(() => plannerStylePublications.id, { onDelete: "cascade" }),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    firstCopiedAt: timestamp("firstCopiedAt", { mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    publicationUserPk: primaryKey({
      columns: [table.publicationId, table.userId],
    }),
  }),
);

// Preferiti: stessa forma del registro delle copie, e per la stessa ragione.
// La chiave composta È il vincolo di idempotenza — una persona può premere il
// cuore quante volte vuole, il contatore si muove una volta sola.
export const plannerStylePublicationFavorites = pgTable(
  "planner_style_publication_favorite",
  {
    publicationId: text("publicationId")
      .notNull()
      .references(() => plannerStylePublications.id, { onDelete: "cascade" }),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => ({
    publicationUserPk: primaryKey({
      columns: [table.publicationId, table.userId],
    }),
    userIdx: index("planner_style_publication_favorite_user_idx").on(table.userId),
  }),
);

// Documenti Planner completi. Il JSON versionato contiene specifica, snapshot
// grafico e composizione; le colonne leggere alimentano la libreria senza
// scaricare l'intero documento per ogni scheda della Dashboard.
export const plannerDocuments = pgTable(
  "planner_document",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    revision: integer("revision").notNull().default(1),
    schemaVersion: integer("schemaVersion").notNull().default(1),
    document: text("document").notNull(),
    documentHash: text("documentHash").notNull(),
    pageCount: integer("pageCount").notNull(),
    profile: text("profile").notNull(),
    format: text("format").notNull(),
    family: text("family").notNull(),
    thumbnailUrl: text("thumbnailUrl"),
    sourceCatalogId: text("sourceCatalogId"),
    sourceCatalogVersion: integer("sourceCatalogVersion"),
    deletedAt: timestamp("deletedAt", { mode: "date" }),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => ({
    userDeletedUpdatedIdx: index("planner_document_user_deleted_updated_idx").on(
      table.userId,
      table.deletedAt,
      table.updatedAt,
    ),
  }),
);

// Pagina viva del Planner: lo slug resta stabile mentre ogni modifica crea una
// fotografia separata. Il riferimento usa il documento Planner canonico: non
// esiste una seconda ownership nascosta nei progetti dell'editor.
export const plannerLivePages = pgTable(
  "planner_live_page",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    ownerId: text("ownerId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    plannerDocumentId: text("plannerDocumentId")
      .notNull()
      .references(() => plannerDocuments.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    status: text("status").notNull().default("active"),
    currentRevision: integer("currentRevision").notNull().default(1),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
    retiredAt: timestamp("retiredAt", { mode: "date" }),
  },
  (table) => ({
    slugUnique: uniqueIndex("planner_live_page_slug_idx").on(table.slug),
    documentUnique: uniqueIndex("planner_live_page_document_idx").on(table.plannerDocumentId),
    ownerUpdatedIdx: index("planner_live_page_owner_updated_idx").on(table.ownerId, table.updatedAt),
  }),
);

export const plannerLiveRevisions = pgTable(
  "planner_live_revision",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    livePageId: text("livePageId")
      .notNull()
      .references(() => plannerLivePages.id, { onDelete: "cascade" }),
    revision: integer("revision").notNull(),
    snapshot: text("snapshot").notNull(),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => ({
    pageRevisionUnique: uniqueIndex("planner_live_revision_page_idx").on(
      table.livePageId,
      table.revision,
    ),
  }),
);

// Fonti calendario del Planner (v58). L'autorizzazione Google e' separata dal
// login: qui vivono soltanto token cifrati e riferimenti remoti cifrati. Il
// documento Planner riceve una fotografia normalizzata, mai questi segreti.
export const plannerCalendarConnections = pgTable(
  "planner_calendar_connection",
  {
    id: text("id").primaryKey(),
    userId: text("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    providerAccountHash: text("providerAccountHash").notNull(),
    label: text("label").notNull(),
    accessTokenEncrypted: text("accessTokenEncrypted").notNull(),
    refreshTokenEncrypted: text("refreshTokenEncrypted").notNull().default(""),
    accessTokenExpiresAt: timestamp("accessTokenExpiresAt", { mode: "date" }).notNull(),
    scopes: text("scopes").notNull(),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
    revokedAt: timestamp("revokedAt", { mode: "date" }),
  },
  (table) => ({
    accountUnique: uniqueIndex("planner_calendar_connection_account_idx").on(
      table.userId, table.provider, table.providerAccountHash,
    ),
    userStatusIdx: index("planner_calendar_connection_user_idx").on(table.userId, table.status, table.updatedAt),
  }),
);

export const plannerCalendarOAuthStates = pgTable(
  "planner_calendar_oauth_state",
  {
    stateHash: text("stateHash").primaryKey(),
    userId: text("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    connectionId: text("connectionId").notNull(),
    verifierEncrypted: text("verifierEncrypted").notNull(),
    returnTo: text("returnTo").notNull().default("/dashboard"),
    expiresAt: timestamp("expiresAt", { mode: "date" }).notNull(),
    usedAt: timestamp("usedAt", { mode: "date" }),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => ({
    expiryIdx: index("planner_calendar_oauth_expiry_idx").on(table.expiresAt),
  }),
);

export const plannerCalendarSources = pgTable(
  "planner_calendar_source",
  {
    id: text("id").primaryKey(),
    userId: text("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    connectionId: text("connectionId").references(() => plannerCalendarConnections.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    name: text("name").notNull(),
    color: text("color"),
    timeZone: text("timeZone"),
    privacy: text("privacy").notNull().default("details"),
    remoteRefEncrypted: text("remoteRefEncrypted").notNull().default(""),
    remoteRefHash: text("remoteRefHash").notNull(),
    enabled: boolean("enabled").notNull().default(true),
    syncCursorEncrypted: text("syncCursorEncrypted").notNull().default(""),
    syncStatus: text("syncStatus").notNull().default("ready"),
    lastSyncedAt: timestamp("lastSyncedAt", { mode: "date" }),
    lastError: text("lastError"),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => ({
    remoteUnique: uniqueIndex("planner_calendar_source_remote_idx").on(
      table.userId, table.kind, table.remoteRefHash,
    ),
    userUpdatedIdx: index("planner_calendar_source_user_idx").on(table.userId, table.updatedAt),
  }),
);

export const plannerCalendarSnapshots = pgTable(
  "planner_calendar_snapshot",
  {
    id: text("id").primaryKey(),
    sourceId: text("sourceId").notNull().references(() => plannerCalendarSources.id, { onDelete: "cascade" }),
    userId: text("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    rangeFrom: text("rangeFrom").notNull(),
    rangeTo: text("rangeTo").notNull(),
    // Il payload è cifrato AES-GCM: contiene appuntamenti personali e non deve
    // diventare una seconda copia leggibile del calendario nel database.
    eventsEncrypted: text("eventsEncrypted").notNull(),
    eventCount: integer("eventCount").notNull(),
    contentHash: text("contentHash").notNull(),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    expiresAt: timestamp("expiresAt", { mode: "date" }).notNull(),
  },
  (table) => ({
    sourceRangeIdx: index("planner_calendar_snapshot_source_idx").on(
      table.sourceId, table.rangeFrom, table.rangeTo, table.createdAt,
    ),
  }),
);

export const plannerCalendarSyncs = pgTable(
  "planner_calendar_sync",
  {
    id: text("id").primaryKey(),
    userId: text("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    sourceId: text("sourceId").notNull().references(() => plannerCalendarSources.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("running"),
    rangeFrom: text("rangeFrom").notNull(),
    rangeTo: text("rangeTo").notNull(),
    eventCount: integer("eventCount").notNull().default(0),
    error: text("error"),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    finishedAt: timestamp("finishedAt", { mode: "date" }),
  },
  (table) => ({
    sourceCreatedIdx: index("planner_calendar_sync_source_idx").on(table.sourceId, table.createdAt),
  }),
);

// ─────────────────────────────────────────────────────────────────────────────
// IL REGISTRO DEI PIANI ASSEGNATI A MANO (3/8, v38)
//
// Tabella NUOVA, quindi sicura secondo la regola di CLAUDE.md: sono le colonne
// su tabelle esistenti (`user`) a dover restare fuori da qui, perché il login
// non deve mai dipendere da una colonna appena aggiunta.
//
// ⚠️ Nessuna chiave primaria su `userId`: è un REGISTRO che si aggiunge, non
// una riga che si sovrascrive. Lo stato corrente è l'ultima riga per persona.
// Con una riga mutabile, il «motivo obbligatorio» del pannello sarebbe una
// falsa garanzia: obbligatorio da scrivere e distrutto al cambio successivo.
// Stesso pattern di `moderation_action` e `proposta`, e per la stessa ragione
// posta da Marco per la moderazione: reversibile, e resta scritto chi ha deciso.
// ─────────────────────────────────────────────────────────────────────────────
export const pianiAssegnati = pgTable("piano_assegnato", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId").notNull(),
  /** "gratis" | "pro" | "ultra" — validato da `ePiano`, non dal database. */
  piano: text("piano").notNull(),
  motivo: text("motivo"),
  assegnatoDa: text("assegnatoDa"),
  scadeIl: timestamp("scadeIl", { mode: "date" }),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
});

// ── VOCE 161 (lettera 218): LE QUOTE PER PERSONA ──
// Il registro che si aggiunge e non si riscrive: chi ha regalato o frenato
// quota AI a UNA persona, quanto, quando e perché. Append-only per patto
// (nessun UPDATE/DELETE nel codice che la scrive), come `moderation_action`.
// La regola sta in `lib/server/quota-persona.ts`; qui solo la forma.
// ── I BLOCCHI DELLE PAGINE EDITABILI (voce 90; il CREATE è verbatim dal
// bootstrap, admin-migrations.ts:593-604) ──
// Dal 12/9 (lettera 267) la tabella è dichiarata anche qui: ogni salvataggio
// inserisce una riga nuova (append-only), così esiste sempre una versione
// precedente a cui tornare. page-content-core.ts resta SQL grezzo: non cambia
// nessun consumatore.
export const pageContent = pgTable("page_content", {
  id: text("id").primaryKey(),
  page: text("page").notNull(),
  content: text("content").notNull(),
  authorId: text("authorId"),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
}, (table) => [
  index("page_content_latest_idx").on(table.page, table.createdAt),
]);
export const quotePersona = pgTable("quota_persona", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId").notNull(),
  /** "regalo" | "freno" | "sospendi" | "riabilita" — validato dalla lib. */
  tipo: text("tipo").notNull(),
  /** Solo per "regalo": quante operazioni care si regalano, quel mese. */
  unita: integer("unita"),
  motivo: text("motivo").notNull(),
  attoreId: text("attoreId"),
  scadeIl: timestamp("scadeIl", { mode: "date" }),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
});

// ── VOCE 38 (14/8): LA SCORSA DEL FEED «SCOPRI».
// L'ordine dei primi 240 posti si calcola UNA VOLTA e si salva qui; le pagine
// successive sono una fetta di questo elenco. Senza, la fila si ricalcola a
// ogni pagina e si muove sotto chi scorre — i candidati «gia' amati» sono
// ordinati per numero di mi piace, che cambia mentre la persona guarda, e
// tornano doppioni e buchi con un cursore che sembrava impedirli.
//
// Il cursore consegnato al browser e' `v1.<id>.<firma>` e non contiene niente:
// tutto cio' che lega la scorsa a chi l'ha aperta sta in queste colonne, e si
// riconfronta a ogni pagina.
export const feedScorse = pgTable("feed_scorsa", {
  id: text("id").primaryKey(),
  /**
   * Impronta HMAC di chi guarda: mai l'identita' in chiaro, mai l'indirizzo IP.
   * ⚠️ Resta un dato PSEUDONIMIZZATO — identifica stabilmente la stessa
   * persona — non un dato anonimo. Per questo la riga scade dopo mezz'ora.
   */
  semePseudonimo: text("semePseudonimo").notNull(),
  sort: text("sort").notNull(),
  limite: integer("limite").notNull(),
  /** Impronta dei filtri normalizzati: lega la scorsa alla domanda che l'ha aperta. */
  improntaFiltri: text("improntaFiltri").notNull(),
  /** Cambia quando si torna indietro: invalida in blocco i cursori gia' emessi. */
  epoca: integer("epoca").notNull(),
  versione: text("versione").notNull(),
  /** L'istante che congela il catalogo, come timestamp. */
  istante: timestamp("istante", { mode: "date" }).notNull(),
  /** Gli id in ordine, come JSON. */
  ordine: text("ordine").notNull(),
  creatoIl: timestamp("creatoIl", { mode: "date" }).notNull().defaultNow(),
  scadeIl: timestamp("scadeIl", { mode: "date" }).notNull(),
}, (table) => [
  index("feed_scorsa_scadenza_idx").on(table.scadeIl),
]);
