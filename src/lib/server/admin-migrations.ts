// ─────────────────────────────────────────────────────────────────────────────
// MIGRAZIONI ADMIN — estratte da `api/[[...route]]/admin.ts` nel terzo
// refactoring (24/7). È lo stesso DDL idempotente di sempre (CREATE TABLE IF
// NOT EXISTS / ALTER TABLE ... ADD COLUMN IF NOT EXISTS), soltanto spostato
// fuori dalla rotta: la rotta resta il controllo d'accesso, questo modulo È lo
// schema applicato in produzione.
// Le colonne su tabelle ESISTENTI (soprattutto "user") restano volutamente
// fuori dallo schema drizzle: il login non deve mai dipendere da una colonna
// appena aggiunta (CLAUDE.md → pattern chiave).
// Aggiungere una migrazione = un blocco `db.execute` qui + il nome in
// MIGRATED_TABLES; dopo il deploy si chiama GET /api/admin/migrate?key=… e si
// verifica che `tables` contenga il nuovo nome.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";

// Nomi esposti da GET /api/admin/migrate: servono a verificare dopo il deploy
// che la migrazione appena aggiunta sia davvero passata in produzione.
export const MIGRATED_TABLES = [
  "feedback",
  "ticket",
  "ticket_message",
  "activity_log",
  "user.createdAt",
  "user.role+seed",
  "user.betaStorico",
  "project_note",
  "user.usage",
  "user.profile-v6",
  "user.email-unique",
  "public_design",
  "design_like",
  "follow",
  "friendship",
  "design_comment",
  "comment_report",
  "notification",
  "collection",
  "collection_item",
  "message",
  "public_design.tags",
  "project_share_link",
  "review_comment",
  "project_review_state",
  "project_version",
  "user_safety",
  "social_report",
  "abuse_review",
  "public_design.canvasSignals",
  "quest_notice",
  "page_content",
  "project_member",
  "project.stage",
  "app_setting",
  "critique",
  "creator_profile",
  "brief",
  "brand_kit",
  "project.quality",
  "user.lastSeenAt",
  "feed_scorsa",
  "brand_kit.multi",
  "bacheche",
  "bacheche.condivise",
  "bacheche.schede",
  "bacheche.assegnate",
  "premi",
  "bacheche.allegati",
  "spazio",
  "ticket_message.bozza",
  "moderation_action",
  "proposta",
  "roadmap_vote",
  "piano_assegnato",
  "immagine_generata",
  "mcp_idempotenza",
  "stripe_evento",
  "posto_promo",
  "storage_budget",
  "storage_utente",
  "storage_reservation",
  "storage_raccolta",
  "premio_evento",
  "consumo_ai",
  "consenso_ordine",
  // ⚠️ LE COLONNE SI DICHIARANO, O IL PULSANTE NON SA DIRE SE SONO ARRIVATE.
  // Aggiunte dentro la v44, che rigira: il numero delle tabelle non cambia, e
  // il 9/8 Marco ha premuto il pulsante due volte leggendo «65» tutte e due le
  // volte — senza nessun modo di sapere se la seconda corsa aveva portato le
  // colonne nuove o se stava guardando il codice di prima. Un elenco che non
  // cambia quando cambia lo schema non e' un elenco, e' una decorazione.
  "consenso_ordine.confermaInviata",
  "consenso_ordine.lingua",
  "preferenza_utente",
  "premio_speso",
  "premio_sconto",
  "link_visita",
  "recesso_richiesta",
  "feedback.esito",
  "feedback.condizioneMancante",
  "ticket.roadmapTitolo",
  "ticket_event",
  "ticket_feedback",
  "planner_style",
  "planner_style_publication",
  "planner_style_publication_copy",
  "planner_style_publication_favorite",
  "planner_style_publication.license",
  "planner_document",
  "planner_live_page",
  "planner_live_revision",
  "planner_calendar_connection",
  "planner_calendar_oauth_state",
  "planner_calendar_source",
  "planner_calendar_snapshot",
  "planner_calendar_sync",
  "richiesta_contatto",
  "publish_run",
  "project_ops",
  "project_presence",
  // Voce 245: gli stili di testo su database (preset + coppie tipografiche).
  "text_style",
  "font_pairing_db",
  // Voce 242: il campo note del progetto (leggibile nella dashboard).
  "project.note",
] as const;

// Applica tutte le migrazioni, in ordine. Idempotente: rilanciarla non fa
// danni. Non cattura gli errori — chi chiama decide come rispondere (la rotta
// admin risponde 500 con il messaggio troncato).
export const runAdminMigrations = async (): Promise<void> => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "feedback" (
      "id" text PRIMARY KEY,
      "userId" text,
      "email" text,
      "message" text NOT NULL,
      "page" text,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "activity_log" (
      "id" text PRIMARY KEY,
      "userId" text NOT NULL,
      "action" text NOT NULL,
      "targetId" text,
      "meta" text,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "activity_user_idx"
    ON "activity_log" ("userId", "createdAt")
  `);
  // v16 (22/7): feedback letti/da leggere nel pannello admin
  await db.execute(sql`
    ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "readAt" timestamp
  `);
  // v2: data d'iscrizione (le righe esistenti prendono now())
  await db.execute(sql`
    ALTER TABLE "user"
    ADD COLUMN IF NOT EXISTS "createdAt" timestamp DEFAULT now()
  `);
  // v3 (19/7): ruoli + seed del superuser (idempotente)
  await db.execute(sql`
    ALTER TABLE "user"
    ADD COLUMN IF NOT EXISTS "role" text NOT NULL DEFAULT 'user'
  `);
  const superuserEmail = process.env.SUPERUSER_EMAIL?.trim().toLowerCase();
  if (superuserEmail) {
    await db.execute(sql`
      UPDATE "user" SET "role" = 'superuser'
      WHERE lower("email") = ${superuserEmail}
    `);
  }
  // v5 (19/7): "per cosa usi Immaginia" (profilo account)
  await db.execute(sql`
    ALTER TABLE "user"
    ADD COLUMN IF NOT EXISTS "usage" text
  `);
  // #92 (16/8): LA BETA STORICA. Chi c'è durante la beta conserva il Pro dopo
  // la chiusura. La colonna nasce a `false` (nessun grandfathering
  // accidentale); il backfill una-tantum marca a `true` chi esiste ORA, cioè
  // l'intera coorte presente durante la beta ancora aperta. Il blocco DO è
  // guardato sull'esistenza della colonna: rilanciare la migrate NON
  // ri-grandfathera nessuno — essenziale, perché la migrate rigira a ogni
  // deploy, anche DOPO la chiusura della beta. Da lì in poi chi è coperto lo
  // decide la REGISTRAZIONE (`betaAperta()`), legata allo stesso interruttore
  // `BETA_OPEN_ACCESS`: nessun secondo default da cambiare a mano, nessuna
  // finestra fragile. La colonna resta FUORI dallo schema drizzle come le
  // altre di `user`, così il login non dipende mai da una colonna appena nata.
  await db.execute(sql`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'user' AND column_name = 'betaStorico'
      ) THEN
        ALTER TABLE "user" ADD COLUMN "betaStorico" boolean NOT NULL DEFAULT false;
        UPDATE "user" SET "betaStorico" = true;
      END IF;
    END $$;
  `);
  // v6 (19/7): campi profilo social — Tranche 1 (studio in
  // docs/STUDIO-PROFILO-SOCIAL.md). Tutte raw, fuori dallo schema drizzle.
  for (const col of [
    "handle",
    "bio",
    "gender",
    '"publicEmail"',
    "country",
    "website",
    "links",
  ]) {
    await db.execute(
      sql.raw(`ALTER TABLE "user" ADD COLUMN IF NOT EXISTS ${col} text`),
    );
  }
  await db.execute(sql`
    ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "birthdate" date
  `);
  // @handle UNICO e case-insensitive; indice PARZIALE così i NULL non
  // contano (chi non ha ancora scelto l'handle non blocca gli altri)
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "user_handle_unique"
    ON "user" (lower("handle")) WHERE "handle" IS NOT NULL
  `);
  // v15 (21/7): centro assistenza con coda e thread bidirezionale.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "ticket" (
      "id" text PRIMARY KEY,
      "userId" text,
      "email" text,
      "subject" text NOT NULL,
      "category" text NOT NULL DEFAULT 'altro',
      "status" text NOT NULL DEFAULT 'aperto',
      "priority" text NOT NULL DEFAULT 'media',
      "assigneeId" text,
      "source" text NOT NULL DEFAULT 'supporto',
      "refId" text,
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "updatedAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "ticket_message" (
      "id" text PRIMARY KEY,
      "ticketId" text NOT NULL,
      "authorId" text,
      "fromAdmin" boolean NOT NULL DEFAULT false,
      "text" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "ticket_user_idx"
    ON "ticket" ("userId", "updatedAt")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "ticket_queue_idx"
    ON "ticket" ("status", "priority", "updatedAt")
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "ticket_source_unique"
    ON "ticket" ("source", "refId")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "ticket_message_idx"
    ON "ticket_message" ("ticketId", "createdAt")
  `);
  // Email univoca senza distinzione maiuscole/minuscole: evita account
  // duplicati e chiude la race tra due registrazioni contemporanee.
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "user_email_unique"
    ON "user" (lower("email"))
  `);
  // v4 (19/7): note di progetto (taccuino richieste cliente)
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "project_note" (
      "id" text PRIMARY KEY,
      "projectId" text NOT NULL,
      "userId" text NOT NULL,
      "text" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "updatedAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "project_note_idx"
    ON "project_note" ("userId", "projectId", "createdAt")
  `);
  // v7 (20/7): IMMAGINIA SOCIAL S1 — snapshot pubblici dei progetti.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "public_design" (
      "id" text PRIMARY KEY,
      "projectId" text NOT NULL UNIQUE,
      "userId" text NOT NULL,
      "title" text NOT NULL,
      "thumbnailUrl" text,
      "json" text NOT NULL,
      "width" integer NOT NULL,
      "height" integer NOT NULL,
      "likeCount" integer NOT NULL DEFAULT 0,
      "useCount" integer NOT NULL DEFAULT 0,
      "publishedAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "public_design_recent_idx"
    ON "public_design" ("publishedAt")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "public_design_user_idx"
    ON "public_design" ("userId", "publishedAt")
  `);
  // v8 (20/7): SOCIAL S2 — "mi piace" (un like per utente+progetto).
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "design_like" (
      "id" text PRIMARY KEY,
      "userId" text NOT NULL,
      "projectId" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "design_like_unique"
    ON "design_like" ("userId", "projectId")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "design_like_project_idx"
    ON "design_like" ("projectId")
  `);
  // v9 (20/7): SOCIAL S2 — "segui" (follower → following, coppia UNICA).
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "follow" (
      "id" text PRIMARY KEY,
      "followerId" text NOT NULL,
      "followingId" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "follow_unique"
    ON "follow" ("followerId", "followingId")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "follow_following_idx" ON "follow" ("followingId")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "follow_follower_idx" ON "follow" ("followerId")
  `);
  // v10 (20/7): SOCIAL S2 — amicizia (richiesta→accetta).
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "friendship" (
      "id" text PRIMARY KEY,
      "requesterId" text NOT NULL,
      "addresseeId" text NOT NULL,
      "status" text NOT NULL DEFAULT 'pending',
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "updatedAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "friendship_pair"
    ON "friendship" ("requesterId", "addresseeId")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "friendship_addressee_idx"
    ON "friendship" ("addresseeId", "status")
  `);
  // v11 (20/7): SOCIAL S3 — commenti + segnalazioni.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "design_comment" (
      "id" text PRIMARY KEY,
      "designId" text NOT NULL,
      "userId" text NOT NULL,
      "text" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "design_comment_idx"
    ON "design_comment" ("designId", "createdAt")
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "comment_report" (
      "id" text PRIMARY KEY,
      "commentId" text NOT NULL,
      "userId" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "comment_report_unique"
    ON "comment_report" ("commentId", "userId")
  `);
  // v12 (20/7): SOCIAL S4 — notifiche (la campanella).
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "notification" (
      "id" text PRIMARY KEY,
      "userId" text NOT NULL,
      "type" text NOT NULL,
      "actorId" text,
      "targetId" text,
      "meta" text,
      "read" boolean NOT NULL DEFAULT false,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "notification_idx"
    ON "notification" ("userId", "createdAt")
  `);
  // v13 (20/7): SOCIAL S4 — raccolte (alla Pinterest) + messaggi privati.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "collection" (
      "id" text PRIMARY KEY,
      "userId" text NOT NULL,
      "name" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "collection_user_idx"
    ON "collection" ("userId")
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "collection_item" (
      "id" text PRIMARY KEY,
      "collectionId" text NOT NULL,
      "designId" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "collection_item_unique"
    ON "collection_item" ("collectionId", "designId")
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "message" (
      "id" text PRIMARY KEY,
      "senderId" text NOT NULL,
      "recipientId" text NOT NULL,
      "text" text NOT NULL,
      "read" boolean NOT NULL DEFAULT false,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "message_recipient_idx"
    ON "message" ("recipientId", "createdAt")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "message_sender_idx"
    ON "message" ("senderId", "createdAt")
  `);
  // v14 (20/7): SOCIAL S4 — hashtag scritti dall'autore sui design pubblici.
  await db.execute(sql`
    ALTER TABLE "public_design" ADD COLUMN IF NOT EXISTS "tags" text
  `);
  // v16 (21/7): collaborazione privata, revisione e versioni.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "project_share_link" (
      "id" text PRIMARY KEY,
      "projectId" text NOT NULL,
      "userId" text NOT NULL,
      "tokenHash" text NOT NULL UNIQUE,
      "role" text NOT NULL DEFAULT 'commenter',
      "expiresAt" timestamp NOT NULL,
      "revokedAt" timestamp,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "project_share_project_idx"
    ON "project_share_link" ("projectId", "createdAt")
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "review_comment" (
      "id" text PRIMARY KEY,
      "projectId" text NOT NULL,
      "shareId" text NOT NULL,
      "authorId" text,
      "guestName" text,
      "text" text NOT NULL,
      "x" integer,
      "y" integer,
      "pageId" text,
      "elementId" text,
      "status" text NOT NULL DEFAULT 'open',
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "updatedAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "review_comment_project_idx"
    ON "review_comment" ("projectId", "createdAt")
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "project_review_state" (
      "projectId" text PRIMARY KEY,
      "status" text NOT NULL DEFAULT 'draft',
      "actorName" text,
      "updatedAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "project_version" (
      "id" text PRIMARY KEY,
      "projectId" text NOT NULL,
      "userId" text NOT NULL,
      "name" text NOT NULL,
      "json" text NOT NULL,
      "width" integer NOT NULL,
      "height" integer NOT NULL,
      "thumbnailUrl" text,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "project_version_idx"
    ON "project_version" ("projectId", "createdAt")
  `);
  // v17 (21/7): blocca/silenzia e report su profili/design.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "user_safety" (
      "id" text PRIMARY KEY, "userId" text NOT NULL,
      "targetUserId" text NOT NULL, "kind" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS "user_safety_unique"
    ON "user_safety" ("userId", "targetUserId", "kind")`);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS "user_safety_target_idx"
    ON "user_safety" ("targetUserId", "kind")`);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "social_report" (
      "id" text PRIMARY KEY, "reporterId" text NOT NULL,
      "targetType" text NOT NULL, "targetId" text NOT NULL,
      "reason" text NOT NULL, "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS "social_report_unique"
    ON "social_report" ("reporterId", "targetType", "targetId")`);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS "social_report_target_idx"
    ON "social_report" ("targetType", "targetId")`);
  // v18 (24/7): revisioni umane della coda antifrode. Non modifica l'account —
  // registra soltanto la decisione, così i falsi positivi non tornano in coda.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "abuse_review" (
      "id" text PRIMARY KEY,
      "userId" text NOT NULL,
      "reviewerId" text,
      "outcome" text NOT NULL,
      "note" text,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "abuse_review_user_idx"
    ON "abuse_review" ("userId", "createdAt")
  `);
  // v19 (24/7): MUSA V2 — segnali visuali del canvas calcolati localmente alla
  // pubblicazione (lib/canvas-signals.ts). Colonna testuale con un JSON breve:
  // niente immagini, niente embedding, nessun costo esterno.
  await db.execute(sql`
    ALTER TABLE "public_design"
    ADD COLUMN IF NOT EXISTS "canvasSignals" text
  `);
  // v20 (24/7): Quest V2 — memoria delle notifiche già inviate. L'indice unico
  // è tutto il meccanismo "sobrio": un traguardo avvisa UNA volta sola, per
  // sempre. Senza questa tabella non sapremmo distinguere "nuovo" da "già
  // visto" e la campanella diventerebbe un assillo.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "quest_notice" (
      "id" text PRIMARY KEY,
      "userId" text NOT NULL,
      "key" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "quest_notice_unique"
    ON "quest_notice" ("userId", "key")
  `);
  // v21 (25/7): contenuti e tema delle pagine statiche, modificabili da Admin.
  // Si salva JSON **strutturato**, mai markup: vedi lib/page-content.ts per il
  // perché. Ogni salvataggio inserisce una riga nuova invece di sovrascrivere,
  // così esiste sempre una versione precedente a cui tornare — la stessa idea
  // della cronologia dei progetti.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "page_content" (
      "id" text PRIMARY KEY,
      "page" text NOT NULL,
      "content" text NOT NULL,
      "authorId" text,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "page_content_latest_idx"
    ON "page_content" ("page", "createdAt")
  `);
  // v22 (25/7): team di progetto con ruoli. Il proprietario NON sta qui — è
  // già `project.userId`: duplicarlo creerebbe due verità sullo stesso fatto.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "project_member" (
      "id" text PRIMARY KEY,
      "projectId" text NOT NULL,
      "userId" text NOT NULL,
      "role" text NOT NULL DEFAULT 'commenter',
      "invitedBy" text,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "project_member_unique"
    ON "project_member" ("projectId", "userId")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "project_member_user_idx"
    ON "project_member" ("userId")
  `);
  // v22b: colonna di stato Kanban sul progetto. Fuori dallo schema drizzle
  // (colonna su tabella esistente), con default che rende ogni progetto
  // storico una bozza — nessuna migrazione dati necessaria.
  await db.execute(sql`
    ALTER TABLE "project"
    ADD COLUMN IF NOT EXISTS "stage" text NOT NULL DEFAULT 'bozza'
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "project_stage_idx"
    ON "project" ("userId", "stage")
  `);

  // ── v23 (25/7): critica strutturata, reputazione e opportunità ──
  // La critica è legata al design PUBBLICO, non al progetto privato: si chiede
  // un parere su ciò che si è deciso di mostrare.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "critique" (
      "id" text PRIMARY KEY,
      "designId" text NOT NULL,
      "authorId" text NOT NULL,
      "recipientId" text NOT NULL,
      "focus" text NOT NULL DEFAULT 'tutto',
      "axes" text NOT NULL,
      "strength" text NOT NULL,
      "suggestion" text NOT NULL,
      "helpful" boolean NOT NULL DEFAULT false,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "critique_once_idx"
    ON "critique" ("designId", "authorId")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "critique_recipient_idx"
    ON "critique" ("recipientId", "createdAt")
  `);
  // Disponibilità e competenze dichiarate. Tabella a parte e non colonne su
  // "user": il login non deve mai dipendere da una colonna appena aggiunta.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "creator_profile" (
      "userId" text PRIMARY KEY,
      "availability" text NOT NULL DEFAULT 'su_richiesta',
      "skills" text NOT NULL DEFAULT '',
      "headline" text,
      "updatedAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  // Richieste aperte. Nessun campo prezzo: pagamenti e contratti sono una
  // decisione commerciale non ancora presa, e un mezzo marketplace nascosto
  // sarebbe la cosa più difficile da smontare dopo.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "brief" (
      "id" text PRIMARY KEY,
      "authorId" text NOT NULL,
      "title" text NOT NULL,
      "description" text NOT NULL DEFAULT '',
      "skills" text NOT NULL DEFAULT '',
      "deadlineDays" integer NOT NULL DEFAULT 7,
      "open" boolean NOT NULL DEFAULT true,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "brief_open_idx" ON "brief" ("open", "createdAt")
  `);

  // ── v25 (28/7): il verdetto del Controllo qualita', accanto al progetto ──
  // Poche decine di byte: il DISEGNO resta dov'e', qui c'e' solo l'esito dei
  // controlli. Il motore gira nell'editor, dove il canvas e' gia' in memoria;
  // calcolarlo sul server vorrebbe dire caricare il JSON di ogni progetto a
  // ogni apertura della Dashboard — il modo esatto in cui il 26/7 la quota
  // Neon e' finita. Colonna su tabella esistente: fuori dallo schema drizzle.
  await db.execute(sql`
    ALTER TABLE "project"
    ADD COLUMN IF NOT EXISTS "qualityJson" text
  `);


  // ── v24 (28/7): Brand Kit — logo, colori, caratteri, contatti riusabili ──
  // Tabella a parte e non colonne su "user": il login non deve mai dipendere
  // da una colonna appena aggiunta. `colors` e' JSON in una colonna testo
  // perche' sono al massimo otto e non si interrogano mai singolarmente.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "brand_kit" (
      "userId" text PRIMARY KEY,
      "name" text NOT NULL DEFAULT '',
      "logoUrl" text,
      "colors" text NOT NULL DEFAULT '[]',
      "fontHeading" text,
      "fontBody" text,
      "contactEmail" text,
      "contactPhone" text,
      "contactSite" text,
      "updatedAt" timestamp NOT NULL DEFAULT now()
    )
  `);

  // ── v24 (26/7): impostazioni modificabili senza deploy ──
  // Nasce per la configurazione SMTP: su Vercel `SMTP_PASS` è «Sensitive» e
  // non è più rileggibile nemmeno dal proprietario, quindi non c'era modo di
  // verificarla. I valori segreti si salvano **cifrati** (vedi
  // `lib/server/app-settings.ts`): una password in chiaro nel database
  // significa che chi legge un backup può mandare email a nome tuo.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "app_setting" (
      "key" text PRIMARY KEY,
      "value" text NOT NULL DEFAULT '',
      "updatedBy" text,
      "updatedAt" timestamp NOT NULL DEFAULT now()
    )
  `);

  // ── v25 (29/7): ultimo accesso (richiesta di Marco) ──
  // Il pannello diceva da quando una persona e' iscritta, e non se sia mai
  // tornata: due colonne che sembrano simili e rispondono a domande opposte —
  // «quanti se ne sono iscritti» contro «quanti la usano ancora».
  //
  // Colonna su "user", quindi **fuori dallo schema drizzle**: le colonne
  // aggiunte a una tabella esistente restano fuori di li' perche' il login non
  // deve mai dipendere da una colonna appena aggiunta (regola gia' pagata).
  // Chi scrive usa SQL grezzo e ingoia l'errore finche' la migrazione non e'
  // stata eseguita: vedi `lib/server/last-seen.ts`.
  //
  // NULL di proposito per le righe esistenti: `now()` come default direbbe che
  // tutti sono passati oggi — un numero inventato al posto di «non lo
  // sappiamo», che e' la cosa che il pannello non deve mai fare.
  await db.execute(sql`
    ALTER TABLE "user"
    ADD COLUMN IF NOT EXISTS "lastSeenAt" timestamp
  `);

  // ── v26 (30/7): PIÙ DI UN BRAND KIT A TESTA ──
  // La tabella nasceva con `userId` come CHIAVE PRIMARIA: una riga per persona,
  // per costruzione. Chi lavora su marchi diversi ne vuole uno per cliente, e la
  // roadmap lo tiene in coda dal 28/7.
  //
  // ── PERCHÉ NON BASTA «AGGIUNGO UNA COLONNA» ──
  // Va spostata la chiave primaria, ed è l'operazione più delicata di tutto
  // questo file: se si applica a metà, la tabella resta senza chiave. Quindi:
  // (1) si aggiunge `id` e lo si riempie **con lo userId** per le righe che ci
  //     sono — così il kit di oggi resta lo stesso oggetto, non un duplicato;
  // (2) si sposta la chiave solo se non è già stata spostata;
  // (3) si aggiunge un indice su `userId`, che da chiave primaria diventa un
  //     campo di ricerca — senza, elencare i kit di una persona sarebbe una
  //     scansione della tabella.
  //
  // Ogni passo guarda il catalogo di Postgres prima di agire: rilanciare la
  // migrazione dieci volte deve fare esattamente quello che fa la prima.
  await db.execute(sql`
    ALTER TABLE "brand_kit" ADD COLUMN IF NOT EXISTS "id" text
  `);
  await db.execute(sql`
    UPDATE "brand_kit" SET "id" = "userId" WHERE "id" IS NULL
  `);
  // `attivo`: quale kit vince quando l'editor chiede «i colori del brand». Senza,
  // con più kit la risposta sarebbe «uno a caso», che è peggio di non averli.
  await db.execute(sql`
    ALTER TABLE "brand_kit" ADD COLUMN IF NOT EXISTS "attivo" boolean NOT NULL DEFAULT false
  `);
  // Il kit che c'era diventa quello attivo: chi aveva un solo brand non deve
  // accorgersi di niente.
  await db.execute(sql`
    UPDATE "brand_kit" b SET "attivo" = true
    WHERE NOT EXISTS (
      SELECT 1 FROM "brand_kit" x WHERE x."userId" = b."userId" AND x."attivo"
    )
  `);
  await db.execute(sql`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'brand_kit_pkey' AND conrelid = '"brand_kit"'::regclass
      ) AND EXISTS (
        SELECT 1 FROM pg_index i
        JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey)
        WHERE i.indrelid = '"brand_kit"'::regclass AND i.indisprimary AND a.attname = 'userId'
      ) THEN
        ALTER TABLE "brand_kit" DROP CONSTRAINT "brand_kit_pkey";
        ALTER TABLE "brand_kit" ALTER COLUMN "id" SET NOT NULL;
        ALTER TABLE "brand_kit" ADD CONSTRAINT "brand_kit_pkey" PRIMARY KEY ("id");
      END IF;
    END $$;
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "brand_kit_user_idx" ON "brand_kit" ("userId")
  `);
  // v27 (30/7): le bacheche. Sta in fondo perche' e' l'ultima arrivata, e
  // chiama una funzione dichiarata sotto: al momento della chiamata il
  // modulo e' gia' stato valutato per intero.
  await v27();
  // v28 (30/7): le bacheche si condividono.
  await v28();
  await v29();
  await v30();
  await v31();
  await v32();
  await v33();
  await v34();
  await v35();
  await v36();
  await v37();
  await v38();
  await v39();
  await v40();
  await v41();
  await v42();
  await v43();
  await v44();
  await v45();
  // Il tetto dello storage, il raccoglitore e la provenienza delle righe.
  await v46();
  await v47();
  await v48();
  await v49();
  await v50();
  await v51();
  await v52();
  await v53();
  await v54();
  await v55();
  await v56();
  await v57();
  await v58();
  await v59();
  await v60();
  await v61();
  await v62();
  await v63();
  // Lo sconto dell'invito all'annuale (voce 95, decisa da Marco il 28/8).
  await v64();
  // Le visite dei link corti (voce 249): uniche per visitatore anonimo.
  await v65();
  // Gli stili di testo su database (voce 245): tabelle + semina built-in.
  await v66();
  // Il campo note dei progetti (voce 242): dettagli leggibili della generazione.
  await v67();
  // L'ultimo uso dei link di condivisione (voce 248): il pannello sa cosa spegnere.
  await v68();
  await v69();
};

// ─────────────────────────────────────────────────────────────────────────────
// v27 — LE BACHECHE (30/7, decisione di Marco: «bacheche che crei tu, come Trello»)
//
// Tre tabelle NUOVE, quindi la migrazione e' la piu' innocua che ci sia: non
// tocca una riga di quelle esistenti, e finche' non gira la Bacheca vecchia
// continua a funzionare com'era.
//
// ── PERCHE' LA POSIZIONE E' UN NUMERO CON LA VIRGOLA ──
// Una scheda spostata fra due altre prende la posizione a META' fra le loro:
// nessuna delle altre righe va riscritta. Con i numeri interi ogni spostamento
// vorrebbe dire aggiornare tutte le schede sotto — su una colonna da cinquanta,
// cinquanta scritture per un trascinamento.
// ─────────────────────────────────────────────────────────────────────────────
const v27 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "board" (
      "id" text PRIMARY KEY,
      "userId" text NOT NULL,
      "nome" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "updatedAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "board_user_idx" ON "board" ("userId")
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "board_column" (
      "id" text PRIMARY KEY,
      "boardId" text NOT NULL,
      "nome" text NOT NULL,
      "posizione" double precision NOT NULL DEFAULT 0,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "board_column_board_idx" ON "board_column" ("boardId")
  `);
  // `projectId` puo' essere nullo: una scheda e' o un progetto (e allora ha la
  // copertina) o un appunto col solo titolo. Marco: «con la possibilita' di
  // mettere dei nomi».
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "board_card" (
      "id" text PRIMARY KEY,
      "boardId" text NOT NULL,
      "columnId" text NOT NULL,
      "projectId" text,
      "titolo" text NOT NULL DEFAULT '',
      "posizione" double precision NOT NULL DEFAULT 0,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "board_card_col_idx" ON "board_card" ("columnId", "posizione")
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v28 — LE BACHECHE CONDIVISE (30/7)
//
// Una tabella nuova, quindi innocua: finche' non gira, le bacheche restano
// personali e non cambia niente.
//
// ── DUE RUOLI, NON QUATTRO ──
// `editor` sposta, aggiunge e toglie schede; `lettore` guarda. Non c'e' un
// «amministratore» perche' il proprietario e' gia' registrato sulla bacheca
// (`board.userId`): un terzo ruolo che duplica quell'informazione e' un posto in
// piu' dove le due verita' possono divergere.
// ─────────────────────────────────────────────────────────────────────────────
const v28 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "board_member" (
      "boardId" text NOT NULL,
      "userId" text NOT NULL,
      "ruolo" text NOT NULL DEFAULT 'editor',
      "createdAt" timestamp NOT NULL DEFAULT now(),
      PRIMARY KEY ("boardId", "userId")
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "board_member_user_idx" ON "board_member" ("userId")
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v29 — LA SCHEDA HA UN CORPO (30/7 — segnalazione di Marco: «nella bacheca
// manca praticamente tutto»).
//
// Una scheda era un titolo, una posizione e un progetto. Su Trello una scheda
// e' il posto dove il lavoro VIVE: descrizione, etichette, scadenza, cose da
// spuntare, e la conversazione di chi ci lavora. Senza quelle, una bacheca e'
// un elenco spostabile — che e' esattamente l'impressione che ha avuto Marco.
//
// ── COLONNE SU UNA TABELLA CHE ESISTE GIA' ──
// Sono aggiunte con `ADD COLUMN IF NOT EXISTS`, e — importante — la lettura
// delle nuove colonne sta in una query SEPARATA da quella di base. Cosi' una
// bacheca continua ad aprirsi anche PRIMA che questa migrazione sia stata
// eseguita: si vedono le schede come ieri, senza il corpo. Metterle nella
// stessa `SELECT` avrebbe fatto sparire tutte le schede fino al momento in cui
// qualcuno preme il pulsante in produzione.
//
// ── LE ETICHETTE SONO UNA STRINGA, NON UNA TABELLA ──
// Sono al massimo sei, prese da un elenco fisso, e servono SEMPRE tutte insieme
// alla scheda. Una tabella di appoggio vorrebbe dire una join in piu' a ogni
// apertura della bacheca per un dato che sta in venti caratteri.
// ─────────────────────────────────────────────────────────────────────────────
const v29 = async () => {
  await db.execute(sql`ALTER TABLE "board_card" ADD COLUMN IF NOT EXISTS "descrizione" text NOT NULL DEFAULT ''`);
  await db.execute(sql`ALTER TABLE "board_card" ADD COLUMN IF NOT EXISTS "completata" boolean NOT NULL DEFAULT false`);
  await db.execute(sql`ALTER TABLE "board_card" ADD COLUMN IF NOT EXISTS "scadenza" timestamp`);
  await db.execute(sql`ALTER TABLE "board_card" ADD COLUMN IF NOT EXISTS "etichette" text NOT NULL DEFAULT ''`);
  await db.execute(sql`ALTER TABLE "board_card" ADD COLUMN IF NOT EXISTS "colore" text`);
  // Lo sfondo della bacheca: e' la prima cosa che si vede, ed e' la ragione per
  // cui una bacheca di Trello si riconosce a colpo d'occhio fra le altre.
  await db.execute(sql`ALTER TABLE "board" ADD COLUMN IF NOT EXISTS "sfondo" text`);

  // Le voci da spuntare: queste SI' una tabella, perche' sono tante, si
  // riordinano, e non servono quando si guarda la bacheca — solo quando si
  // apre la scheda.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "board_check" (
      "id" text PRIMARY KEY,
      "cardId" text NOT NULL,
      "testo" text NOT NULL,
      "fatta" boolean NOT NULL DEFAULT false,
      "posizione" double precision NOT NULL DEFAULT 0,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "board_check_card_idx" ON "board_check" ("cardId", "posizione")
  `);

  // I commenti. `autoreNome` si scrive QUI invece di leggerlo con una join a
  // ogni apertura: e' il nome al momento del commento, ed e' anche quello che
  // resta giusto se la persona cambia nome o esce dalla bacheca.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "board_comment" (
      "id" text PRIMARY KEY,
      "cardId" text NOT NULL,
      "userId" text NOT NULL,
      "autoreNome" text NOT NULL DEFAULT '',
      "testo" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "board_comment_card_idx" ON "board_comment" ("cardId", "createdAt")
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v30 — CHI SI OCCUPA DI QUESTA SCHEDA (30/7 — lista di Marco, punti 1 e 2)
//
// ── PERCHE' UNA STRINGA E NON UNA TABELLA ──
// Stessa ragione delle etichette: gli assegnati sono pochi (una scheda con
// otto responsabili non ha nessun responsabile), servono SEMPRE insieme alla
// scheda, e i nomi si risolvono lato client dall'elenco dei membri che la
// bacheca gia' manda. Una tabella vorrebbe dire una join in piu' a ogni
// apertura per un dato che sta in cento caratteri.
//
// ── E `avvisatoIl` ──
// Serve a non rimandare la stessa mail dieci volte se qualcuno preme il
// pulsante dieci volte: e' il tipo di cosa che trasforma un avviso utile in
// una ragione per mettere il mittente fra lo spam.
// ─────────────────────────────────────────────────────────────────────────────
const v30 = async () => {
  await db.execute(sql`ALTER TABLE "board_card" ADD COLUMN IF NOT EXISTS "assegnati" text NOT NULL DEFAULT ''`);
  await db.execute(sql`ALTER TABLE "board_card" ADD COLUMN IF NOT EXISTS "avvisatoIl" timestamp`);
};

// ─────────────────────────────────────────────────────────────────────────────
// v31 — CODICI INVITO E PREMI (30/7 — decisioni di Marco).
//
// ── PERCHE' L'USO E' UNA RIGA E NON UN CONTATORE ──
// Un contatore «inviti: 7» non si puo' controllare: se sbaglia, non c'e' modo
// di sapere dove. Una riga per uso dice CHI ha usato CHE codice e QUANDO ha
// pagato — quindi il totale si ricalcola sempre, e un errore si trova.
//
// ── `pagato` E' UNA COLONNA, NON UNA TABELLA A PARTE ──
// Il premio scatta al PAGAMENTO e non all'iscrizione: premiare le iscrizioni
// e' un invito a creare account finti. La riga nasce quando qualcuno usa il
// codice e diventa premiante quando paga; due tabelle vorrebbero dire due
// verita' sulla stessa persona.
//
// ── `accettato` SUL FEEDBACK ──
// La scala dei beta tester (2 → 3 mesi, 5 → 12) conta le segnalazioni
// ACCETTATE, non quelle mandate. «Accettata» e' una decisione di chi legge, e
// deve lasciare una traccia: senza, «feedback vero» resta una promessa che
// qualcuno si sentira' tradire.
// ─────────────────────────────────────────────────────────────────────────────
const v31 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "premio_codice" (
      "userId" text PRIMARY KEY,
      "codice" text NOT NULL UNIQUE,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "premio_uso" (
      "id" text PRIMARY KEY,
      "codice" text NOT NULL,
      "userId" text NOT NULL UNIQUE,
      "pagato" boolean NOT NULL DEFAULT false,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "premio_uso_codice_idx" ON "premio_uso" ("codice")
  `);
  await db.execute(sql`ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "accettato" boolean NOT NULL DEFAULT false`);
};

// ─────────────────────────────────────────────────────────────────────────────
// v32 — ALLEGATI E COPERTINA SULLA SCHEDA (31/7 — segnalazione di Marco).
//
// ── PERCHE' GLI ALLEGATI SONO UNA TABELLA E LE ETICHETTE NO ──
// Un allegato ha un nome, un indirizzo, un peso e una data: quattro campi che
// non stanno in una stringa. E ce ne possono essere dieci. Le etichette sono
// sei valori da un elenco chiuso; qui il numero non ha un tetto naturale.
//
// ── `copertina` E' UNA COLONNA E NON «IL PRIMO ALLEGATO» ──
// Su Trello la copertina si SCEGLIE fra gli allegati, e cambiarla non deve
// voler dire riordinare i file. Sono due cose diverse: quale immagine
// rappresenta la scheda, e quali file ci sono attaccati.
//
// Il nome del campo e' `copertinaFile` perche' `copertina` sulla scheda letta
// e' gia' l'anteprima del PROGETTO collegato: due significati sullo stesso
// nome sono il modo di ritrovarsi l'anteprima sbagliata senza capire perche'.
// ─────────────────────────────────────────────────────────────────────────────
const v32 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "board_allegato" (
      "id" text PRIMARY KEY,
      "cardId" text NOT NULL,
      "nome" text NOT NULL,
      "url" text NOT NULL,
      "peso" integer NOT NULL DEFAULT 0,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "board_allegato_card_idx" ON "board_allegato" ("cardId", "createdAt")
  `);
  await db.execute(sql`ALTER TABLE "board_card" ADD COLUMN IF NOT EXISTS "copertinaFile" text`);
};

// -----------------------------------------------------------------------------
// v33 - LO SPAZIO OCCUPATO DA OGNI PERSONA (31/7 - richiesta di Marco).
//
// Fino a oggi NON C'ERA NESSUN LIMITE: un account gratuito poteva caricare
// all'infinito. Con la pubblicita' accesa sarebbero stati gigabyte pagati da
// noi per gente che non paga, e nessuno se ne sarebbe accorto fino alla
// fattura.
//
// -- UNA RIGA PER FILE, NON UN CONTATORE --
// Un contatore "spazio usato" che si incrementa prima o poi diverge, e quando
// diverge non c'e' modo di sapere di quanto ne' di correggerlo. Una riga per
// file dice CHE COSA occupa lo spazio: il totale si ricalcola sempre, e chi
// vuole fare pulizia sa cosa cancellare.
// -----------------------------------------------------------------------------
const v33 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "user_file" (
      "chiave" text PRIMARY KEY,
      "userId" text NOT NULL,
      "peso" integer NOT NULL DEFAULT 0,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "user_file_user_idx" ON "user_file" ("userId")
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v34 - LE BOZZE DI RISPOSTA AI TICKET (31/7, voce 19 - decisione di Marco:
// «prepara, io confermo»).
//
// -- PERCHE' DUE COLONNE E NON UNA TABELLA NUOVA --
// Una bozza E' un messaggio: stesso ticket, stesso testo, stesso ordine
// cronologico. Metterla in una tabella a parte vorrebbe dire riunire due
// elenchi a ogni lettura e tenerli allineati per sempre - e il giorno in cui
// una bozza viene approvata, spostarla. Una colonna dice la stessa cosa senza
// nessuna di queste conseguenze.
//
// -- IL VALORE DI RIPOSO E' `false`, E NON E' UN DETTAGLIO --
// I messaggi che esistono gia' sono risposte VERE, gia' lette dalle persone.
// Se la colonna nascesse `true` sparirebbero tutti dai thread in un colpo. Il
// default sicuro e' quello che lascia il passato dov'e'.
//
// `bozzaDi` dice CHI l'ha scritta (es. "mcp:<id del token>"): una risposta
// preparata da un'automazione e approvata da una persona deve restare
// distinguibile da una scritta a mano, o fra sei mesi non si sa piu' chi ha
// detto cosa a un cliente.
// ─────────────────────────────────────────────────────────────────────────────
const v34 = async () => {
  await db.execute(sql`
    ALTER TABLE "ticket_message"
    ADD COLUMN IF NOT EXISTS "bozza" boolean NOT NULL DEFAULT false
  `);
  await db.execute(sql`
    ALTER TABLE "ticket_message" ADD COLUMN IF NOT EXISTS "bozzaDi" text
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v35 - LE AZIONI DI MODERAZIONE (31/7, voce 2 della coda).
//
// UNA TABELLA NUOVA E NESSUNA COLONNA SU `user`. E' la scelta che conta:
//   1. lo stato corrente di un account si DERIVA dall'ultima riga, quindi
//      annullare e' scrivere un'altra riga - la reversibilita' non e' una
//      funzione in piu', e' come e' fatto;
//   2. resta scritto CHI ha deciso e PERCHE', per sempre, perche' non si
//      aggiorna niente: si aggiunge;
//   3. `user` non cambia, e il login non dipende mai da una colonna nuova -
//      la regola sta in CLAUDE.md ed e' costata una volta.
//
// L'indice su ("userId", "createdAt" DESC) serve alla domanda che si fa a ogni
// pubblicazione: qual e' l'ultima decisione su questo account.
// ─────────────────────────────────────────────────────────────────────────────
const v35 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "moderation_action" (
      "id" text PRIMARY KEY,
      "userId" text NOT NULL,
      "azione" text NOT NULL,
      "motivo" text,
      "fino" timestamp,
      "attoreId" text,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "moderation_action_user_idx"
    ON "moderation_action" ("userId", "createdAt" DESC)
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v36 - LE PROPOSTE DELL'ASSISTENTE (1/8, voci 20 e 21 - decisione di Marco:
// «prepara, io confermo», la stessa delle bozze ai ticket).
//
// UNA TABELLA SOLA per tre cose diverse - moderare un account, cambiargli il
// ruolo, mandargli un avviso - perche' la parte che conta e' identica: una
// riga che NON ha ancora fatto niente e che aspetta una persona. Tre tabelle
// vorrebbero dire tre posti dove dimenticarsi di controllare lo stato.
//
// `stato` NOT NULL con valore di riposo `in_attesa`: una proposta che nascesse
// senza stato sarebbe una proposta che nessun elenco mostra e che nessuno
// decidera' mai. E la colonna e' quella su cui si fa il lucchetto contro la
// doppia approvazione - un avviso e' una mail a persone vere, e parte una
// volta sola.
// ─────────────────────────────────────────────────────────────────────────────
const v36 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "proposta" (
      "id" text PRIMARY KEY,
      "tipo" text NOT NULL,
      "bersaglioId" text NOT NULL,
      "azione" text NOT NULL,
      "dati" text,
      "motivo" text,
      "propostaDa" text NOT NULL,
      "stato" text NOT NULL DEFAULT 'in_attesa',
      "decisaDa" text,
      "decisaIl" timestamp,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "proposta_stato_idx"
    ON "proposta" ("stato", "createdAt" DESC)
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v37 - IL VOTO SULLA ROADMAP (2/8, voce 8 della coda).
//
// ── IL VINCOLO STA NEL DATABASE, NON IN UN `if` ──
// `UNIQUE ("ticketId", "userId")`: un voto per persona per richiesta, garantito
// dallo schema. Due clic ravvicinati o due schede aperte sono modi NORMALI di
// mandare due volte la stessa richiesta, e nessuno dei due produce un errore -
// e' la stessa ragione del lucchetto sulle proposte (rel. 87). Un controllo
// scritto nel codice si puo' saltare aprendo l'API a mano; un indice no.
//
// ── IL TITOLO PUBBLICO E' UNA COLONNA NUOVA, E SERVE ──
// Fino a oggi la roadmap pubblica mostrava il `subject` del ticket **cosi'
// com'e' scritto dall'utente**: bastava promuovere un ticket con un insulto o
// un indirizzo email nell'oggetto per pubblicarlo sul sito. `roadmapTitolo` e'
// il testo che l'admin riscrive prima di promuovere - la moderazione vera di
// questa voce, non un vezzo.
// ─────────────────────────────────────────────────────────────────────────────
const v37 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "roadmap_vote" (
      "id" text PRIMARY KEY,
      "ticketId" text NOT NULL,
      "userId" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "roadmap_vote_unique"
    ON "roadmap_vote" ("ticketId", "userId")
  `);
  await db.execute(sql`
    ALTER TABLE "ticket" ADD COLUMN IF NOT EXISTS "roadmapTitolo" text
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v38 — I TRE PIANI ASSEGNABILI DAL PANNELLO (3/8, richiesta di Marco: «dal
// pannello admin posso modificare quando l'utente è normale, Pro o Ultra»)
//
// ── ⚠️ PERCHÉ UNA TABELLA NUOVA E NON UNA COLONNA SU `subscription` ──
// Un piano REGALATO da Marco e uno COMPRATO su Stripe non sono la stessa cosa,
// e metterli nella stessa riga produce due guasti concreti:
//   · il giorno che i webhook Stripe si accendono, il webhook riscriverebbe la
//     riga e cancellerebbe la decisione presa a mano, in silenzio;
//   · e `lib/server/promo.ts` conta `SELECT COUNT(*) FROM "subscription"` per
//     sapere quanti posti restano del prezzo di lancio. Un regalo scritto lì
//     **ruberebbe un posto dei 500 a 5,90 €** a qualcuno che avrebbe pagato.
//
// ── ⚠️ ED È UN REGISTRO CHE SI AGGIUNGE, NON UNA RIGA CHE SI SOVRASCRIVE ──
// Nessuna chiave primaria su `userId`. Lo stato corrente è **l'ultima riga**
// per persona, e le precedenti restano. È lo stesso pattern di
// `moderation_action` (v35) e `proposta` (v36), e per la stessa ragione che
// Marco aveva già posto per la moderazione: **reversibile, e resta scritto chi
// l'ha deciso**. Con una riga mutabile il «motivo obbligatorio» sarebbe una
// falsa garanzia — obbligatorio da scrivere, distrutto al cambio successivo.
//
// `scadeIl` nullable: un regalo può avere una fine (tre mesi al beta tester)
// oppure no (un collaboratore). Chi lo legge lo confronta con `adesso` passato
// da fuori — vedi `features/subscriptions/piani.ts`, non in una `WHERE > now()`,
// così il caso «esattamente il giorno della scadenza» si può provare.
// ─────────────────────────────────────────────────────────────────────────────
const v38 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "piano_assegnato" (
      "id" text PRIMARY KEY,
      "userId" text NOT NULL,
      "piano" text NOT NULL,
      "motivo" text,
      "assegnatoDa" text,
      "scadeIl" timestamp,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "piano_assegnato_user_idx"
    ON "piano_assegnato" ("userId", "createdAt" DESC)
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v39 - LE IMMAGINI GENERATE RESTANO TUE (voce 58, 7/8)
//
// Una riga per immagine tenuta. Il FILE sta nello spazio sotto
// `generate/<userId>/…` e pesa dentro `user_file` come ogni altro caricamento:
// qui c'e' solo cio' che serve per ritrovarla e per rimetterla nel foglio —
// la chiave, la richiesta scritta, e le misure.
//
// ⚠️ `prompt` si conserva perche' e' l'unico modo di RICONOSCERE un'immagine in
// una griglia di cento miniature. Non e' un dato in piu' per curiosita': senza,
// la funzione promessa («ritrovi le tue immagini») consegna un mucchio di
// quadratini indistinguibili.
//
// L'indice e' su `("userId", "createdAt" DESC)` perche' le due sole letture
// sono «le ultime di questa persona» e la potatura, che ordina per data.
// ─────────────────────────────────────────────────────────────────────────────
const v39 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "immagine_generata" (
      "chiave" text PRIMARY KEY,
      "userId" text NOT NULL,
      "prompt" text NOT NULL DEFAULT '',
      "width" integer NOT NULL DEFAULT 0,
      "height" integer NOT NULL DEFAULT 0,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "immagine_generata_user_idx"
    ON "immagine_generata" ("userId", "createdAt" DESC)
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v40 - I RETRY DI UN ASSISTENTE NON CREANO DOPPIONI (voce 81, 7/8)
//
// Un client che non riceve risposta in tempo **rifa' la chiamata**: e' il
// comportamento normale di ogni libreria HTTP, non l'eccezione. Senza una
// memoria delle richieste gia' servite, ogni ritentativo su
// `immaginia_create_project` crea un progetto in piu' — e chi guarda la
// dashboard vede tre copie dello stesso lavoro senza sapere perche'.
//
// La chiave e' scelta da CHI CHIAMA (`idempotencyKey`), non da noi: solo il
// client sa che due richieste sono lo stesso gesto. La chiave e' unica **per
// utente**, non globale: due persone possono usare "abc" senza scontrarsi.
//
// `risultato` resta NULL finche' il lavoro e' in corso, e questo e' il pezzo
// che conta: distingue «gia' fatto, ecco la risposta» da «lo sto facendo
// adesso, riprova fra un attimo». Senza quella distinzione due chiamate
// simultanee finirebbero per crearne due lo stesso.
// ─────────────────────────────────────────────────────────────────────────────
const v40 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "mcp_idempotenza" (
      "userId" text NOT NULL,
      "chiave" text NOT NULL,
      "operazione" text NOT NULL,
      "risultato" text,
      "createdAt" timestamp NOT NULL DEFAULT now(),
      PRIMARY KEY ("userId", "chiave")
    )
  `);
  // Serve a ripulire le prenotazioni vecchie senza scandire tutta la tabella.
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "mcp_idempotenza_eta_idx"
    ON "mcp_idempotenza" ("createdAt")
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v41 — IL REGISTRO DEGLI EVENTI DI STRIPE (8/8, blocco 4)
//
// ── PERCHE' SERVE ──
// Stripe **ritenta**: se il nostro webhook risponde male, o lentamente, o se la
// consegna si perde per strada, lo stesso evento arriva di nuovo — e puo'
// arrivare anche in parallelo alla prima consegna. Fino a oggi il webhook non
// aveva nessuna protezione: un `checkout.session.completed` riconsegnato faceva
// un secondo `INSERT` nella tabella `subscription`, cioe' una seconda riga per
// lo stesso abbonamento. E quella tabella e' quella CONTATA per sapere quanti
// dei 500 posti promozionali restano: una riga doppia ruba un posto a 5,90 a
// qualcuno che avrebbe pagato.
//
// ── PERCHE' UNA CHIAVE PRIMARIA E NON UN «SELECT POI INSERT» ──
// Fra un `SELECT` e un `INSERT` ci sta un'altra consegna dello stesso evento:
// tutte e due leggono «non c'e'» e proseguono. La serializzazione deve venire
// dal database, non dal nostro codice — e' lo stesso ragionamento scritto in
// `mcp-idempotenza.ts`, e qui vale identico.
//
// ── I DUE CAMPI CHE SEMBRANO DI TROPPO ──
// `soggetto` (l'abbonamento a cui l'evento si riferisce) e `creatoIl` (quando
// Stripe l'ha generato) non servono alla deduplica: servono a un problema
// diverso e piu' insidioso, l'ordine di consegna. `customer.subscription.deleted`
// porta la fine del periodo un giorno nel passato per togliere l'accesso; se un
// `invoice.payment_succeeded` per lo stesso abbonamento arriva DOPO — evento
// diverso, quindi la deduplica lo lascia passare, giustamente — riscrive quella
// data nel futuro e **resuscita l'accesso di un abbonamento cancellato**.
// Con questi due campi si puo' guardare se per quell'abbonamento c'e' gia' una
// cancellazione piu' recente, e non risorgere.
// ─────────────────────────────────────────────────────────────────────────────
const v41 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "stripe_evento" (
      "id" text PRIMARY KEY,
      "tipo" text NOT NULL,
      "soggetto" text,
      "creatoIl" timestamp NOT NULL,
      "vistoIl" timestamp NOT NULL DEFAULT now()
    )
  `);
  // Per la guardia sull'ordine: «per questo abbonamento, qual e' l'evento piu'
  // recente che ho gia' elaborato?». Senza indice sarebbe una scansione a ogni
  // webhook.
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "stripe_evento_soggetto_idx"
    ON "stripe_evento" ("soggetto", "creatoIl")
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v42 — I 500 POSTI IN PROMOZIONE, UNO PER UNO (8/8, blocco 4)
//
// ── PERCHE' NON BASTAVA CONTARE GLI ABBONAMENTI ──
// Fino a oggi «quanti dei 500 posti restano» si rispondeva con
// `SELECT COUNT(*) FROM "subscription"`. Con un prezzo solo era esatto. Con otto
// prezzi non lo e' piu': **chi compra l'Ultra brucerebbe un posto della
// promozione del Pro**, e cosi' chi entra a prezzo pieno. La promessa e' «i
// primi 500 clienti Pro a 5,90», non «i primi 500 clienti».
//
// E c'era un secondo difetto sotto: quella tabella non ha un vincolo di
// unicita', quindi una riga doppia — un ritentativo di Stripe, un riabbonamento
// — rubava un posto a qualcuno che avrebbe pagato.
//
// ── PERCHE' `serial` E NON UN CONTEGGIO ──
// Il numero del posto lo assegna Postgres. Calcolarlo noi con un
// `MAX(numero) + 1` sarebbe una corsa: due pagamenti nello stesso istante
// leggerebbero lo stesso massimo. Con una sequenza la serializzazione e' del
// database, che e' l'unico posto dove puo' stare.
//
// ── ⚠️ E IL CONTATORE NON TORNA MAI INDIETRO ──
// Le righe non si cancellano MAI, nemmeno quando qualcuno disdice: e' una
// richiesta esplicita di Marco. Chi ha preso il prezzo di lancio ha occupato un
// posto, e se disdicendo lo liberasse il numero risalirebbe — cosa che nessuno
// capirebbe, e che permetterebbe di rientrare a 5,90 dopo essere usciti. La
// disdetta fa perdere il prezzo, non restituisce il posto.
//
// ── L'UNICITA' E' SULL'UTENTE ──
// Un posto per cliente pagante, qualunque periodicita' scelga: e' scritto nella
// correzione al mandato. `ON CONFLICT ("userId") DO NOTHING` rende
// l'assegnazione ripetibile senza doppioni, che serve perche' il webhook puo'
// essere consegnato piu' volte.
// ─────────────────────────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
// v43 — IL CONSENSO ALL'ORDINE, SCRITTO PRIMA DI STRIPE (8/8)
//
// ── PERCHE' UNA TABELLA E NON UN CAMPO ──
// L'art. 51 comma 2 del Codice del Consumo pretende che, direttamente prima del
// pulsante, il cliente veda quattro cose e riconosca espressamente che l'ordine
// comporta l'obbligo di pagare. E l'art. 51 comma 8 pretende una richiesta
// ESPLICITA e separata per far partire subito il servizio dentro i 14 giorni di
// recesso. Senza quella richiesta, l'art. 57 comma 3 dice che chi recede non
// paga NULLA per quello che ha usato.
//
// ⚠️ Quelle spunte non possono stare sulla pagina di Stripe: li' il testo che si
// puo' aggiungere e' decorativo e non registra un consenso. Devono stare su una
// NOSTRA schermata, e il consenso va SCRITTO — perche' fra un anno, se qualcuno
// contesta, la domanda sara' «cosa ha visto e cosa ha spuntato», e la risposta
// non puo' essere «ci fidiamo».
//
// ── COSA SI CONSERVA, E PERCHE' PROPRIO QUESTO ──
// Non basta un `true`: si conserva **cosa aveva davanti**. Il piano, la
// periodicita', la fascia e il prezzo in centesimi congelati in quel momento —
// perche' il listino cambia e la prova deve dire quanto costava allora — piu' la
// versione dei Termini mostrata. E le due spunte separate, che sono due fatti
// giuridici diversi.
//
// La riga si scrive PRIMA di aprire Stripe, non dopo il pagamento: il consenso
// si da' all'ordine. Se poi il carrello viene abbandonato resta una riga senza
// sessione, ed e' corretto cosi' — non consuma niente e racconta cos'e'
// successo.
// ─────────────────────────────────────────────────────────────────────────────
const v44 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "consenso_ordine" (
      "id" text PRIMARY KEY,
      "userId" text NOT NULL,
      "piano" text NOT NULL,
      "periodicita" text NOT NULL,
      "fase" text NOT NULL,
      "prezzoCentesimi" integer NOT NULL,
      "terminiVersione" text NOT NULL,
      "obbligoDiPagare" boolean NOT NULL DEFAULT false,
      "attivazioneImmediata" boolean NOT NULL DEFAULT false,
      "sessionId" text,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  // Per ritrovare l'ultimo consenso di una persona senza scandire la tabella:
  // serve al webhook, che deve legare il consenso all'abbonamento nato.
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "consenso_ordine_utente_idx"
    ON "consenso_ordine" ("userId", "createdAt")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "consenso_ordine_sessione_idx"
    ON "consenso_ordine" ("sessionId")
  `);
  // ⚠️ Aggiunta il 9/8, con la conferma d'ordine. Serve a due cose: non mandare
  // la stessa conferma due volte se Stripe riconsegna l'evento a metà, e sapere
  // a chi NON è arrivata — che è l'unica email di Immaginia la cui assenza
  // costa soldi (art. 57 c.4 del Codice del Consumo azzera quello che si può
  // trattenere in caso di recesso). Prima di oggi il progetto non aveva nessun
  // registro degli invii: l'unica traccia era una riga nei log.
  await db.execute(sql`
    ALTER TABLE "consenso_ordine"
    ADD COLUMN IF NOT EXISTS "confermaInviata" timestamp
  `);
  // ⚠️ In che lingua gli abbiamo presentato l'ordine. Non è un dato di comodo:
  // è parte del consenso. Fra un anno la domanda non sarà solo «che cosa aveva
  // davanti», ma «in che lingua gliel'abbiamo scritto» — e la conferma
  // d'ordine, che è un documento contrattuale, deve uscire in quella.
  await db.execute(sql`
    ALTER TABLE "consenso_ordine"
    ADD COLUMN IF NOT EXISTS "lingua" text NOT NULL DEFAULT 'it'
  `);
};

const v42 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "posto_promo" (
      "numero" serial PRIMARY KEY,
      "userId" text NOT NULL UNIQUE,
      "subscriptionId" text,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v43 — IL REGISTRO DEGLI INVITI SI SCRIVE IN CODA (8/8, blocco L6)
//
// ── COS'ERA ──
// `premio_uso` aveva una colonna `pagato`, e il webhook faceva
// `UPDATE ... SET "pagato" = true`. Funziona finche' la storia va in un verso
// solo. Non ci va: un pagamento **rimborsato** o contestato deve togliere il
// premio, e con un booleano l'unico modo e' riscriverlo — cioe' cancellare il
// fatto che quel mese era stato riconosciuto. E nessuno puo' piu' dire QUANDO
// una segnalazione e' diventata pagante: `createdAt` e' la data dell'uso del
// codice, non del pagamento.
//
// ── PERCHE' LA CHIAVE PRIMARIA E' UNA SEQUENZA E NON UNA DATA ──
// Due fatti nello stesso millisecondo sono possibili: il webhook di Stripe
// consegna in parallelo. Con `ORDER BY at` due righe pari si ordinerebbero a
// caso, e lo stato di un premio diventerebbe **non deterministico** — cioe' un
// utente potrebbe vedere sei mesi oggi e cinque domani senza che sia successo
// niente. `bigserial` e' crescente per costruzione: e' l'ordine, non un
// dettaglio di implementazione.
//
// ── ⚠️ LA COLONNA `pagato` RESTA, MA DA QUI IN POI NON SI LEGGE PIU' ──
// Non si cancella: contiene la storia fino a oggi, ed e' proprio quella che
// questa migrazione **ricopia** negli eventi. Toglierla sarebbe l'unica
// operazione distruttiva di tutto il blocco, e non serve a niente. Da adesso lo
// stato lo da' `premio_evento`, e un cancello in `check-roadmap-consistency`
// verifica che nessuna query torni a leggerla: due sorgenti di verita' sullo
// stesso fatto sono il modo in cui i conti dei premi cominciano a divergere.
//
// ── IL RICOPIATURA E' RIPETIBILE ──
// `WHERE NOT EXISTS` invece di un flag: rilanciare la migrazione — che questo
// progetto fa premendo un pulsante — non deve produrre due `usato` per lo
// stesso invito, altrimenti il registro comincia con un doppione.
// ─────────────────────────────────────────────────────────────────────────────
const v43 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "premio_evento" (
      "seq" bigserial PRIMARY KEY,
      "usoId" text NOT NULL,
      "tipo" text NOT NULL,
      "at" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "premio_evento_uso_idx"
    ON "premio_evento" ("usoId", "seq" DESC)
  `);
  // La storia che c'e' gia': prima l'uso, poi il pagamento se c'era. L'ordine
  // fra i due lo da' la sequenza, quindi le due istruzioni non si possono
  // invertire.
  await db.execute(sql`
    INSERT INTO "premio_evento" ("usoId", "tipo", "at")
    SELECT u."id", 'usato', u."createdAt" FROM "premio_uso" u
    WHERE NOT EXISTS (
      SELECT 1 FROM "premio_evento" e WHERE e."usoId" = u."id" AND e."tipo" = 'usato'
    )
  `);
  await db.execute(sql`
    INSERT INTO "premio_evento" ("usoId", "tipo", "at")
    SELECT u."id", 'pagato', u."createdAt" FROM "premio_uso" u
    WHERE u."pagato" AND NOT EXISTS (
      SELECT 1 FROM "premio_evento" e WHERE e."usoId" = u."id" AND e."tipo" = 'pagato'
    )
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v45 — IL CONTATORE DEI CONSUMI AI (voce 88, 8/8)
//
// ── PERCHE' UN CONTATORE E NON UNA RIGA PER CHIAMATA ──
// La v43, poche ore prima, fa il contrario: una riga per fatto, mai
// modificata. La scelta opposta qui non e' un ripensamento, e' la stessa
// domanda con un'altra risposta. Un premio e' UN IMPEGNO VERSO QUALCUNO:
// quando lo si contesta bisogna poter mostrare la storia. Una chiamata all'AI
// non e' un impegno verso nessuno, e' un consumo — e una riga per chiamata
// vorrebbe dire centinaia di migliaia di righe al mese su un database a
// consumo, che il 26/7 abbiamo gia' esaurito una volta.
//
// ── LA CHIAVE E' (persona, mese, operazione) ──
// Il tipo si tiene perche' «da dove viene la spesa?» e' la prima domanda di
// chi paga la bolletta, e senza il tipo la risposta e' «dall'AI», che non
// serve a niente. Tre colonne nella chiave, un incremento atomico:
// `ON CONFLICT DO UPDATE SET n = n + 1` e' UNA istruzione, quindi due
// richieste in parallelo non possono leggere lo stesso numero e scriverne uno
// solo. Stesso ragionamento della deduplica del webhook di Stripe (v41).
//
// ── E IL MESE E' UNA STRINGA `2026-08`, NON UNA DATA ──
// Perche' il confine del mese lo decide il SERVER in UTC (vedi
// `features/ai/quota.ts`): salvando una data, un giorno qualcuno la
// convertirebbe nel fuso di chi guarda e il primo del mese ci sarebbe un'ora
// in cui la barra e il blocco non sono d'accordo. Una stringa non si converte
// per sbaglio. Con lo zero davanti, cosi' «2026-01» e «2026-10» si ordinano
// giusti.
// ─────────────────────────────────────────────────────────────────────────────
const v45 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "consumo_ai" (
      "userId" text NOT NULL,
      "mese" text NOT NULL,
      "operazione" text NOT NULL,
      "n" integer NOT NULL DEFAULT 0,
      "aggiornatoIl" timestamp NOT NULL DEFAULT now(),
      PRIMARY KEY ("userId", "mese", "operazione")
    )
  `);
  // Per il pannello: «chi ha consumato di piu' questo mese» e' una scansione
  // per mese, non per persona.
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "consumo_ai_mese_idx" ON "consumo_ai" ("mese")
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ RINUMERATE DA v43/v44/v45 A v46/v47/v48 l'8/8, fondendo su main.
// L'altra sessione aveva gia' usato quei numeri per `premio_evento`,
// `consenso_ordine` e `consumo_ai`. Due blocchi con lo stesso nome non
// darebbero nessun errore visibile: il secondo vincerebbe e il primo non
// verrebbe mai eseguito, quindi una tabella mancherebbe in produzione
// senza che niente lo dica. Rinumerare era sicuro perche' queste
// migrazioni non sono mai state distribuite: nessun database le ha viste.
// ─────────────────────────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
// v46 — IL TETTO DELLO STORAGE (8/8, ordine esecutivo di Marco)
//
// ── PERCHE' ──
// Fino a oggi il limite di spazio esisteva su UNA porta sola (`/api/upload`) e
// il contatore si apriva da solo quando il database cadeva. Sette percorsi
// scrivevano su R2 senza controllo e senza registrazione, e la potatura del
// cestino non poteva cancellarli perche' cercava righe che nessuno scriveva.
// R2 fattura per ACCOUNT: un limite per utente non e' un tetto.
//
// ── ⚠️ NASCE CHIUSO, E NON E' PRUDENZA ECCESSIVA ──
// `scritture_bloccate` parte a `true` e `riconciliato_il` a NULL. Il bucket
// contiene gia' oggetti che non stanno in `user_file`: un contatore a zero con
// le scritture aperte direbbe «vuoto» di un bucket pieno, e il primo tetto
// verrebbe calcolato su un totale falso. Si apre A MANO dopo la scansione
// completa e il confronto con le metriche Cloudflare.
//
// ── LE PRENOTAZIONI SONO UNA TABELLA A PARTE ──
// `user_file` resta il registro dei soli oggetti CONFERMATI. Se una
// prenotazione vivesse dentro `user_file`, il rollback di una sovrascrittura
// cancellerebbe la riga del vecchio oggetto lasciandolo su R2: un file pagato e
// invisibile, cioe' il difetto che stiamo chiudendo.
// ─────────────────────────────────────────────────────────────────────────────
const v46 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "storage_budget" (
      "id" text PRIMARY KEY DEFAULT 'globale',
      "byte_confermati" bigint NOT NULL DEFAULT 0,
      "byte_prenotati" bigint NOT NULL DEFAULT 0,
      "class_a_periodo" bigint NOT NULL DEFAULT 0,
      "class_b_periodo" bigint NOT NULL DEFAULT 0,
      "periodo" text NOT NULL DEFAULT '',
      "scritture_bloccate" boolean NOT NULL DEFAULT true,
      "riconciliato_il" timestamp,
      CONSTRAINT "storage_budget_solo_globale" CHECK ("id" = 'globale'),
      CONSTRAINT "storage_budget_byte_conf_non_neg" CHECK ("byte_confermati" >= 0),
      CONSTRAINT "storage_budget_byte_pren_non_neg" CHECK ("byte_prenotati" >= 0),
      CONSTRAINT "storage_budget_class_a_non_neg" CHECK ("class_a_periodo" >= 0),
      CONSTRAINT "storage_budget_class_b_non_neg" CHECK ("class_b_periodo" >= 0)
    )
  `);
  // La riga unica. `DO NOTHING`: rieseguire la migrazione non deve azzerare i
  // contatori ne' riaprire le scritture.
  await db.execute(sql`
    INSERT INTO "storage_budget" ("id", "periodo") VALUES ('globale', '')
    ON CONFLICT ("id") DO NOTHING
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "storage_utente" (
      "user_id" text PRIMARY KEY,
      "byte_confermati" bigint NOT NULL DEFAULT 0,
      "byte_prenotati" bigint NOT NULL DEFAULT 0,
      CONSTRAINT "storage_utente_conf_non_neg" CHECK ("byte_confermati" >= 0),
      CONSTRAINT "storage_utente_pren_non_neg" CHECK ("byte_prenotati" >= 0)
    )
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "storage_reservation" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "chiave" text NOT NULL,
      "user_id" text NOT NULL,
      "peso_atteso" bigint NOT NULL,
      "peso_precedente" bigint NOT NULL DEFAULT 0,
      "delta_prenotato" bigint NOT NULL,
      "sha256_atteso" text NOT NULL,
      "stato" text NOT NULL,
      "chiave_sostituita" text,
      "inviata_il" timestamp,
      "scade_il" timestamp NOT NULL,
      "created_at" timestamp NOT NULL DEFAULT now(),
      CONSTRAINT "storage_reservation_stato" CHECK
        ("stato" IN ('prenotato','ambiguo','confermato','annullato')),
      CONSTRAINT "storage_reservation_delta_non_neg" CHECK ("delta_prenotato" >= 0)
    )
  `);
  // UNA sola prenotazione viva per chiave. L'indice parziale e' cio' che fa
  // fallire la seconda di due richieste simultanee sulla stessa chiave.
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "una_prenotazione_viva_per_chiave"
      ON "storage_reservation" ("chiave")
      WHERE "stato" IN ('prenotato','ambiguo')
  `);

  // `user_file` guadagna il checksum VERO e l'ETag. Il primo e' la prova che il
  // raccoglitore usa per decidere; il secondo resta un indizio debole, perche'
  // su caricamento multiparte l'ETag non e' il checksum del contenuto.
  await db.execute(sql`ALTER TABLE "user_file" ADD COLUMN IF NOT EXISTS "etag" text`);
  await db.execute(sql`ALTER TABLE "user_file" ADD COLUMN IF NOT EXISTS "sha256" text`);
};

// ─────────────────────────────────────────────────────────────────────────────
// v47 — IL RACCOGLITORE (8/8)
//
// Quello che serve al processo periodico che guarda le prenotazioni rimaste
// indietro. Tre cose, e nessuna e' un dettaglio:
//
// 1. UN INDICE per trovarle. Senza, ogni corsa leggerebbe l'intera tabella:
//    all'inizio costa niente, dopo un anno costa una corsa che va in timeout
//    proprio quando ci sono piu' cose da sistemare.
//
// 2. QUANDO L'HA GUARDATA E QUANTE VOLTE. Una prenotazione ambigua di un
//    oggetto caricato prima dell'8/8 non ha lo sha256 nei metadati, quindi e'
//    **indecidibile per sempre**: senza questi campi il raccoglitore rifarebbe
//    la stessa HEAD su R2 a ogni corsa, in eterno, pagando operazioni per
//    riottenere la stessa risposta. Con questi, rallenta e poi smette.
//
// 3. COSA HA VISTO. Le ambigue le risolve una persona, e una persona che apre
//    la tabella deve trovare scritto perche' quella riga e' li'.
// ─────────────────────────────────────────────────────────────────────────────
const v47 = async () => {
  // L'indice serve alla domanda vera del raccoglitore: «quali prenotazioni sono
  // ancora vive e gia' scadute?». E' parziale sullo stato, cosi' non cresce con
  // le milioni di righe confermate, che al raccoglitore non interessano.
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "storage_reservation_da_guardare"
      ON "storage_reservation" ("scade_il")
      WHERE "stato" IN ('prenotato','ambiguo')
  `);

  await db.execute(
    sql`ALTER TABLE "storage_reservation" ADD COLUMN IF NOT EXISTS "controllato_il" timestamp`,
  );
  await db.execute(sql`
    ALTER TABLE "storage_reservation"
      ADD COLUMN IF NOT EXISTS "controlli" integer NOT NULL DEFAULT 0
  `);
  await db.execute(
    sql`ALTER TABLE "storage_reservation" ADD COLUMN IF NOT EXISTS "nota" text`,
  );

  // Quando riguardarla. ⚠️ NULL vuol dire «appena puoi»: e' il valore con cui
  // nascono le righe esistenti, ed e' quello giusto — una prenotazione mai
  // guardata va guardata.
  await db.execute(
    sql`ALTER TABLE "storage_reservation" ADD COLUMN IF NOT EXISTS "riguarda_dopo" timestamp`,
  );

  // Il diario delle corse. Serve a distinguere «non c'era niente da fare» da
  // «non ha girato»: e' la stessa distinzione che il cestino ha gia' imparato.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "storage_raccolta" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "iniziata_il" timestamp NOT NULL DEFAULT now(),
      "finita_il" timestamp,
      "innescata_da" text NOT NULL,
      "guardate" integer NOT NULL DEFAULT 0,
      "confermate" integer NOT NULL DEFAULT 0,
      "lasciate_ambigue" integer NOT NULL DEFAULT 0,
      "allarmi" integer NOT NULL DEFAULT 0,
      "class_b_spese" integer NOT NULL DEFAULT 0,
      "esito" text,
      CONSTRAINT "storage_raccolta_innesco" CHECK
        ("innescata_da" IN ('cron','pannello','prova'))
    )
  `);

  // ⚠️ UNA SOLA CORSA VIVA ALLA VOLTA, E LO DECIDE L'INDICE.
  // Su Vercel due invocazioni possono sovrapporsi (il cron riparte mentre la
  // precedente e' ancora in piedi, oppure qualcuno preme il pulsante nel
  // pannello). La tentazione e' `INSERT … WHERE NOT EXISTS (…)`, che **non e'
  // atomico** sotto l'isolamento normale di PostgreSQL: due transazioni
  // guardano entrambe prima che l'altra abbia scritto e passano tutte e due.
  // E' lo stesso difetto che aveva gia' fatto respingere un disegno delle
  // prenotazioni. Un indice unico parziale invece e' una promessa del
  // database: la seconda INSERT fallisce, e il fallimento e' il segnale.
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "una_sola_raccolta_viva"
      ON "storage_raccolta" (("finita_il" IS NULL))
      WHERE "finita_il" IS NULL
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v48 — LA PROVENIENZA DI OGNI RIGA (8/8, difetto trovato da Marco)
//
// ── IL DIFETTO ──
// La prima stesura dell'uscita sottraeva `GREATEST(0, byte_confermati - peso)`.
// Sembrava prudente. Non lo era:
//
//   `byte_confermati` = 100, che sono i byte di UN FILE NUOVO contabilizzato.
//   In `user_file` c'e' anche una riga STORICA da 100, che nel contatore non e'
//   mai entrata (esisteva prima che il contatore esistesse).
//   Si cancella la riga storica → 100 - 100 = 0.
//   I byte del file nuovo sono spariti dal contatore, e il file c'e' ancora.
//
// Il `GREATEST` non impediva l'errore: **nascondeva** l'unico sintomo che
// l'avrebbe rivelato. Un contatore che sbaglia in silenzio e' il difetto che
// tutto questo lavoro esiste per chiudere.
//
// ── LA CORREZIONE ──
// Ogni riga dichiara se e' dentro al conto. Le storiche nascono `false` e non
// muovono niente quando spariscono; quelle confermate dal tetto nascono `true`.
// La riconciliazione, quando verra' eseguita, stabilira' il totale vero e
// marchera' le righe che ci ha messo dentro.
// ─────────────────────────────────────────────────────────────────────────────
// ──────────────────────────────────────────────────────────────────────────────
// v49 — LE PREFERENZE SEGUONO LA PERSONA, NON IL BROWSER (9/8)
//
// La scelta di quali pulsanti mostrare nella barra dell'editor viveva in
// `localStorage`: cambi computer e torna com'era. Marco l'aveva chiesta lui a
// luglio e non la ritrovava.
//
// ⚠️ Generica di proposito: chiave primaria (utente, chiave), non una colonna
// per preferenza. Cosi' la prossima non chiede un'altra migrazione, e non si
// tocca la tabella `user` — il login non deve mai dipendere da una colonna
// appena aggiunta. L'elenco delle chiavi ammesse e' chiuso e sta nel codice
// (`lib/server/preferenze-utente.ts`), non qui: il database non e' il posto
// dove si decide che cosa il browser puo' scrivere.
// ──────────────────────────────────────────────────────────────────────────────
const v49 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "preferenza_utente" (
      "userId" text NOT NULL,
      "chiave" text NOT NULL,
      "valore" text NOT NULL,
      "updatedAt" timestamp NOT NULL DEFAULT now(),
      PRIMARY KEY ("userId", "chiave")
    )
  `);
};

// ──────────────────────────────────────────────────────────────────────────────
// v50 (9/8) — I MESI SPESI. Perche' un premio si incassa UNA VOLTA SOLA.
//
// ── PERCHE' UNA TABELLA NUOVA E NON UN QUARTO FATTO IN `premio_evento` ──
// Perche' `premio_evento` e' il registro **degli inviti**: ogni riga appartiene
// a un `usoId`, e lo stato di un invito e' il suo ultimo fatto
// (`statoDiUnInvito`). Una spesa non appartiene a nessun invito — si spende un
// saldo, che viene anche dalle segnalazioni beta — e scriverla li' dentro
// avrebbe un effetto **rovesciato**: l'ultimo fatto di quell'invito diventerebbe
// `speso`, quindi `ePagante` risponderebbe no, quindi il mese maturato
// sparirebbe. Spendere un mese ne cancellerebbe uno.
//
// ── E' APPEND-ONLY COME L'ALTRO, PER LA STESSA RAGIONE ──
// Nessuna colonna «saldo» da decrementare. Una riga per spesa avvenuta, mai
// modificata: quando qualcuno contesta il proprio conteggio — «avevo tre mesi e
// me ne trovo uno» — c'e' da leggere **quando** e **su quale abbonamento** sono
// finiti gli altri due. «Fidati del numero» non e' una risposta.
//
// ⚠️ L'INDICE UNICO SU `riferimento` E' LA PARTE CHE VALE SOLDI. Stripe
// riconsegna gli eventi, e una riconsegna che scrive una seconda riga
// raddoppierebbe la spesa — cioe' toglierebbe a qualcuno dei mesi che ha.
// L'`INSERT ... ON CONFLICT DO NOTHING` da solo non basterebbe: senza un indice
// non c'e' nessun conflitto da rilevare. Il riferimento e' l'id
// dell'abbonamento Stripe, che e' uno per abbonamento — quindi un
// riabbonamento, che e' una spesa nuova e legittima, passa.
// ──────────────────────────────────────────────────────────────────────────────
const v50 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "premio_speso" (
      "seq" bigserial PRIMARY KEY,
      "userId" text NOT NULL,
      "mesi" integer NOT NULL,
      "riferimento" text NOT NULL,
      "at" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "premio_speso_riferimento"
      ON "premio_speso" ("riferimento")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "premio_speso_utente" ON "premio_speso" ("userId")
  `);
};

// ──────────────────────────────────────────────────────────────────────────────
// v51 (9/8) — L'ESITO DI UNA SEGNALAZIONE, E QUALE CONDIZIONE E' MANCATA.
//
// I Termini (sez. 23) promettono: «se non accogliamo una segnalazione ti diciamo
// quale delle tre condizioni manca». Fino a oggi non c'era **niente** con cui
// mantenerla: una colonna `accettato boolean`, e basta.
//
// ⚠️ E `false` voleva dire due cose diverse: «valutata e non accolta» e «nessuno
// l'ha ancora guardata». Con un valore solo per due stati, dire a una persona
// che la sua segnalazione e' stata valutata era **impossibile** — non per
// pigrizia dell'interfaccia, per assenza del dato.
//
// `accettato` resta, ed e' ancora la colonna che conta i mesi: non si tocca la
// logica che vale soldi per rifarle il vestito. `esito` la accompagna e le due
// si scrivono **sempre insieme**, in una sola UPDATE (`decidiSegnalazione`).
// ──────────────────────────────────────────────────────────────────────────────
const v51 = async () => {
  await db.execute(sql`
    ALTER TABLE "feedback"
      ADD COLUMN IF NOT EXISTS "esito" text NOT NULL DEFAULT 'in-attesa'
  `);
  await db.execute(sql`
    ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "condizioneMancante" text
  `);
  await db.execute(sql`ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "decisoIl" timestamp`);
  // ⚠️ LE RIGHE CHE ESISTONO GIA' NON SONO TUTTE «IN ATTESA». Quelle gia'
  // accettate a mano prima di oggi hanno `accettato = true`: lasciarle in
  // attesa direbbe a quelle persone che la loro segnalazione non e' ancora
  // stata guardata, mentre i loro mesi sono gia' contati. Si allinea l'esito a
  // quello che la colonna dei soldi dice gia'.
  await db.execute(sql`
    UPDATE "feedback" SET "esito" = 'accolta'
    WHERE "accettato" = true AND "esito" <> 'accolta'
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v52 — LA PRESA DEL PROGETTO PRIMA DI DISTRUGGERLO (10/8)
//
// ⚠️ IL DIFETTO. La potatura sceglie i progetti scaduti, poi per ognuno toglie
// i file da R2 e infine cancella le righe. Fra la scelta e la cancellazione
// passa tempo — le operazioni su R2 sono chiamate di rete — e in quel tempo la
// persona puo' premere «Ripristina». Fino al 10/8 le due cose non si vedevano:
// il ripristino rimetteva `deletedAt` a NULL, la potatura proseguiva lo stesso,
// e restava un progetto vivo nella dashboard **senza piu' i suoi file**.
//
// ⚠️ E il contrario e' altrettanto brutto: due corse sovrapposte che prendono
// lo stesso progetto lo distruggono due volte, e la seconda trova le righe
// gia' sparite e i contatori gia' scesi.
//
// La colonna e' una PRESA: si scrive con un UPDATE condizionato a
// «in_distruzione_dal IS NULL», che e' atomico per costruzione, e da quel
// momento il ripristino non passa piu'.
//
// ⚠️ NON si libera da sola, ed e' voluto. Se una corsa muore dopo aver tolto i
// file, il progetto NON deve tornare ripristinabile: i suoi file non ci sono
// piu', e ridarlo indietro vuoto sarebbe una bugia peggiore di un progetto che
// non torna. La distruzione invece riprende: chi distrugge puo' riprendere una
// presa vecchia, chi ripristina no.
// ─────────────────────────────────────────────────────────────────────────────
const v52 = async () => {
  await db.execute(sql`
    ALTER TABLE "project"
      ADD COLUMN IF NOT EXISTS "in_distruzione_dal" timestamp
  `);
  // L'indice serve alla corsa notturna, che filtra sempre su questa colonna.
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "project_in_distruzione"
      ON "project" ("in_distruzione_dal")
     WHERE "in_distruzione_dal" IS NOT NULL
  `);
};

// ──────────────────────────────────────────────────────────────────────────────
// v53 (10/8) — IL REGISTRO DELLE RICHIESTE DI RECESSO E RIMBORSO.
//
// I Termini promettono il rimborso entro 14 giorni dalla richiesta, e sotto
// quella promessa non c'era niente: nessuna tabella, nessuno scadenzario. Una
// richiesta viveva in una casella di posta, cioe' in un posto dove nessuno puo'
// dire quante ce ne sono e quali stanno per scadere.
//
// ⚠️ Nessuna colonna «scadenza»: si somma alla data della richiesta. Una data
// scritta due volte prima o poi diverge, e questa e' la data che dice se
// abbiamo rispettato la legge.
// ──────────────────────────────────────────────────────────────────────────────
const v53 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "recesso_richiesta" (
      "id" text PRIMARY KEY DEFAULT gen_random_uuid()::text,
      "userId" text,
      "email" text,
      "tipo" text NOT NULL DEFAULT 'recesso',
      "motivo" text,
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "chiusaIl" timestamp
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "recesso_aperte" ON "recesso_richiesta" ("chiusaIl", "createdAt")
  `);
};

// ──────────────────────────────────────────────────────────────────────────────
// v54 (10/8) — CHIUSURA, VALUTAZIONE E ARCHIVIO DEI TICKET.
//
// Proposta di Federico adottata da Marco: anche chi ha aperto il ticket puo'
// chiuderlo e, DOPO la chiusura, lasciare un voto/commento facoltativo. Il
// pannello conserva il controllo completo, ma non puo' archiviare o cestinare
// un lavoro aperto. Un suggerimento accolto passa alla roadmap e il dialogo si
// chiude: il lavoro continua li', invece di restare appeso nel supporto.
//
// Due tabelle nuove, nessuna colonna sulla tabella che il 6/8 aveva gia'
// spento l'assistenza. Gli eventi si aggiungono e non si riscrivono: chiusura,
// riapertura, archivio e cestino restano ricostruibili.
// ──────────────────────────────────────────────────────────────────────────────
const v54 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "ticket_event" (
      "seq" bigserial PRIMARY KEY,
      "ticketId" text NOT NULL,
      "tipo" text NOT NULL,
      "actorId" text,
      "motivo" text,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "ticket_event_ticket_idx"
      ON "ticket_event" ("ticketId", "seq")
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "ticket_feedback" (
      "ticketId" text PRIMARY KEY,
      "userId" text NOT NULL,
      "voto" text,
      "commento" text,
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "updatedAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "ticket_feedback_user_idx"
      ON "ticket_feedback" ("userId", "createdAt")
  `);
};

// v55 (12/8) - STILI PLANNER PRIVATI E SNAPSHOT PUBBLICI.
//
// Lo stile che una persona continua a modificare e la versione visibile nella
// community sono righe diverse. Pubblicare fotografa il JSON normalizzato;
// modifiche successive al privato non riscrivono cio che altri stanno vedendo.
const v55 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "planner_style" (
      "id" text PRIMARY KEY DEFAULT gen_random_uuid()::text,
      "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
      "name" text NOT NULL,
      "revision" integer NOT NULL DEFAULT 1
        CONSTRAINT "planner_style_revision_positive" CHECK ("revision" > 0),
      "style" text NOT NULL,
      "sourcePublicationId" text,
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "updatedAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "planner_style_user_updated_idx"
      ON "planner_style" ("userId", "updatedAt")
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "planner_style_publication" (
      "id" text PRIMARY KEY DEFAULT gen_random_uuid()::text,
      "sourceStyleId" text NOT NULL
        REFERENCES "planner_style"("id") ON DELETE CASCADE,
      "authorId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
      "title" text NOT NULL,
      "description" text,
      "style" text NOT NULL,
      "snapshotRevision" integer NOT NULL
        CONSTRAINT "planner_style_publication_snapshot_revision_positive"
        CHECK ("snapshotRevision" > 0),
      "revision" integer NOT NULL DEFAULT 1
        CONSTRAINT "planner_style_publication_revision_positive"
        CHECK ("revision" > 0),
      "copyCount" integer NOT NULL DEFAULT 0
        CONSTRAINT "planner_style_publication_copy_count_nonnegative"
        CHECK ("copyCount" >= 0),
      "publishedAt" timestamp NOT NULL DEFAULT now(),
      "updatedAt" timestamp NOT NULL DEFAULT now(),
      "withdrawnAt" timestamp
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "planner_style_publication_source_idx"
      ON "planner_style_publication" ("sourceStyleId")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "planner_style_publication_gallery_idx"
      ON "planner_style_publication" ("withdrawnAt", "publishedAt")
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "planner_style_publication_copy" (
      "publicationId" text NOT NULL
        REFERENCES "planner_style_publication"("id") ON DELETE CASCADE,
      "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
      "firstCopiedAt" timestamp NOT NULL DEFAULT now(),
      PRIMARY KEY ("publicationId", "userId")
    )
  `);
};

// v56 (12/8) - PLANNER COMPLETI SALVATI NELL'ACCOUNT.
//
// Tabella nuova e indipendente dai progetti Fabric. Lo snapshot JSON e'
// versionato; revisione e proprietario restano colonne SQL per impedire sia le
// sovrascritture concorrenti sia letture fra account diversi.
const v56 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "planner_document" (
      "id" text PRIMARY KEY DEFAULT gen_random_uuid()::text,
      "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
      "name" text NOT NULL,
      "revision" integer NOT NULL DEFAULT 1
        CONSTRAINT "planner_document_revision_positive" CHECK ("revision" > 0),
      "schemaVersion" integer NOT NULL DEFAULT 1
        CONSTRAINT "planner_document_schema_version_positive" CHECK ("schemaVersion" > 0),
      "document" text NOT NULL,
      "documentHash" text NOT NULL,
      "pageCount" integer NOT NULL
        CONSTRAINT "planner_document_page_count" CHECK ("pageCount" BETWEEN 1 AND 500),
      "profile" text NOT NULL,
      "format" text NOT NULL,
      "family" text NOT NULL,
      "thumbnailUrl" text,
      "sourceCatalogId" text,
      "sourceCatalogVersion" integer
        CONSTRAINT "planner_document_catalog_version_positive"
        CHECK ("sourceCatalogVersion" IS NULL OR "sourceCatalogVersion" > 0),
      "deletedAt" timestamp,
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "updatedAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "planner_document_user_deleted_updated_idx"
      ON "planner_document" ("userId", "deletedAt", "updatedAt")
  `);
};

// v57 (12/8) - PAGINA VIVA DEL PLANNER E REVISIONI APPEND-ONLY.
//
// La pagina conserva uno slug casuale e stabile; il contenuto pubblico vive in
// fotografie numerate. Non c'e' nessuna UPDATE sulla tabella delle revisioni:
// un trigger lo impedisce anche se una futura rotta sbaglia query.
// `plannerDocumentId` punta al documento canonico creato immediatamente prima
// dalla v56: questa migrazione non inventa una seconda fonte di ownership.
const v57 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "planner_live_page" (
      "id" text PRIMARY KEY DEFAULT gen_random_uuid()::text,
      "ownerId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
      "plannerDocumentId" text NOT NULL
        REFERENCES "planner_document"("id") ON DELETE CASCADE,
      "slug" text NOT NULL,
      "status" text NOT NULL DEFAULT 'active'
        CONSTRAINT "planner_live_page_status_valid"
        CHECK ("status" IN ('active', 'retired')),
      "currentRevision" integer NOT NULL DEFAULT 1
        CONSTRAINT "planner_live_page_revision_positive"
        CHECK ("currentRevision" > 0),
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "updatedAt" timestamp NOT NULL DEFAULT now(),
      "retiredAt" timestamp
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "planner_live_page_slug_idx"
      ON "planner_live_page" ("slug")
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "planner_live_page_document_idx"
      ON "planner_live_page" ("plannerDocumentId")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "planner_live_page_owner_updated_idx"
      ON "planner_live_page" ("ownerId", "updatedAt")
  `);
  await db.execute(sql`
    COMMENT ON COLUMN "planner_live_page"."plannerDocumentId" IS
      'Reference to planner_document.id (v56); ownership is also checked by the API.'
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "planner_live_revision" (
      "id" text PRIMARY KEY DEFAULT gen_random_uuid()::text,
      "livePageId" text NOT NULL
        REFERENCES "planner_live_page"("id") ON DELETE CASCADE,
      "revision" integer NOT NULL
        CONSTRAINT "planner_live_revision_positive" CHECK ("revision" > 0),
      "snapshot" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "planner_live_revision_page_idx"
      ON "planner_live_revision" ("livePageId", "revision")
  `);
  await db.execute(sql`
    CREATE OR REPLACE FUNCTION "planner_live_revision_reject_update"()
    RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      RAISE EXCEPTION 'planner_live_revision is immutable';
    END;
    $$
  `);
  await db.execute(sql`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_trigger WHERE tgname = 'planner_live_revision_no_update'
      ) THEN
        CREATE TRIGGER "planner_live_revision_no_update"
          BEFORE UPDATE ON "planner_live_revision"
          FOR EACH ROW EXECUTE FUNCTION "planner_live_revision_reject_update"();
      END IF;
    END;
    $$
  `);
};

// v58 (12/8) - FONTI CALENDARIO PRO DEL PLANNER.
//
// Il consenso Calendar non riusa quello del login Google: state e PKCE sono
// monouso e i token restano cifrati. Le fonti remote non entrano nel JSON del
// Planner; quel documento riceve soltanto snapshot normalizzati e limitati
// all'intervallo scelto dalla persona.
const v58 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "planner_calendar_connection" (
      "id" text PRIMARY KEY,
      "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
      "provider" text NOT NULL
        CONSTRAINT "planner_calendar_connection_provider" CHECK ("provider" = 'google'),
      "providerAccountHash" text NOT NULL,
      "label" text NOT NULL,
      "accessTokenEncrypted" text NOT NULL,
      "refreshTokenEncrypted" text NOT NULL DEFAULT '',
      "accessTokenExpiresAt" timestamp NOT NULL,
      "scopes" text NOT NULL,
      "status" text NOT NULL DEFAULT 'active'
        CONSTRAINT "planner_calendar_connection_status" CHECK ("status" IN ('active', 'revoked', 'error')),
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "updatedAt" timestamp NOT NULL DEFAULT now(),
      "revokedAt" timestamp
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "planner_calendar_connection_account_idx"
      ON "planner_calendar_connection" ("userId", "provider", "providerAccountHash")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "planner_calendar_connection_user_idx"
      ON "planner_calendar_connection" ("userId", "status", "updatedAt")
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "planner_calendar_oauth_state" (
      "stateHash" text PRIMARY KEY,
      "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
      "connectionId" text NOT NULL,
      "verifierEncrypted" text NOT NULL,
      "returnTo" text NOT NULL DEFAULT '/dashboard',
      "expiresAt" timestamp NOT NULL,
      "usedAt" timestamp,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "planner_calendar_oauth_expiry_idx"
      ON "planner_calendar_oauth_state" ("expiresAt")
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "planner_calendar_source" (
      "id" text PRIMARY KEY,
      "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
      "connectionId" text REFERENCES "planner_calendar_connection"("id") ON DELETE CASCADE,
      "kind" text NOT NULL
        CONSTRAINT "planner_calendar_source_kind" CHECK ("kind" IN ('google', 'ics-upload', 'ics-feed')),
      "name" text NOT NULL,
      "color" text,
      "timeZone" text,
      "privacy" text NOT NULL DEFAULT 'details'
        CONSTRAINT "planner_calendar_source_privacy" CHECK ("privacy" IN ('details', 'busy')),
      "remoteRefEncrypted" text NOT NULL DEFAULT '',
      "remoteRefHash" text NOT NULL,
      "enabled" boolean NOT NULL DEFAULT true,
      "syncCursorEncrypted" text NOT NULL DEFAULT '',
      "syncStatus" text NOT NULL DEFAULT 'ready'
        CONSTRAINT "planner_calendar_source_status" CHECK ("syncStatus" IN ('ready', 'syncing', 'error')),
      "lastSyncedAt" timestamp,
      "lastError" text,
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "updatedAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "planner_calendar_source_remote_idx"
      ON "planner_calendar_source" ("userId", "kind", "remoteRefHash")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "planner_calendar_source_user_idx"
      ON "planner_calendar_source" ("userId", "updatedAt")
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "planner_calendar_snapshot" (
      "id" text PRIMARY KEY,
      "sourceId" text NOT NULL REFERENCES "planner_calendar_source"("id") ON DELETE CASCADE,
      "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
      "rangeFrom" text NOT NULL,
      "rangeTo" text NOT NULL,
      "eventsEncrypted" text NOT NULL,
      "eventCount" integer NOT NULL
        CONSTRAINT "planner_calendar_snapshot_count" CHECK ("eventCount" BETWEEN 0 AND 1500),
      "contentHash" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "expiresAt" timestamp NOT NULL
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "planner_calendar_snapshot_source_idx"
      ON "planner_calendar_snapshot" ("sourceId", "rangeFrom", "rangeTo", "createdAt")
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "planner_calendar_sync" (
      "id" text PRIMARY KEY,
      "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
      "sourceId" text NOT NULL REFERENCES "planner_calendar_source"("id") ON DELETE CASCADE,
      "status" text NOT NULL DEFAULT 'running'
        CONSTRAINT "planner_calendar_sync_status" CHECK ("status" IN ('running', 'success', 'error')),
      "rangeFrom" text NOT NULL,
      "rangeTo" text NOT NULL,
      "eventCount" integer NOT NULL DEFAULT 0
        CONSTRAINT "planner_calendar_sync_count" CHECK ("eventCount" BETWEEN 0 AND 1500),
      "error" text,
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "finishedAt" timestamp
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "planner_calendar_sync_source_idx"
      ON "planner_calendar_sync" ("sourceId", "createdAt")
  `);
};

const v48 = async () => {
  // ⚠️ `DEFAULT false` E' LA META' DEL LAVORO: le righe che esistono gia'
  // vengono riempite con `false`, che e' esattamente la verita' su di loro.
  await db.execute(sql`
    ALTER TABLE "user_file"
      ADD COLUMN IF NOT EXISTS "conteggiato_nel_budget" boolean NOT NULL DEFAULT false
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v59 — LA SCORSA DEL FEED (14/8, voce 38)
//
// L'ordine di «Scopri» si calcola una volta e si conserva qui per mezz'ora.
//
// ⚠️ **La riga contiene un dato PSEUDONIMIZZATO, non un dato non personale.**
// `semePseudonimo` e' un HMAC stabile di chi guarda: non e' l'identita' in
// chiaro, ma resta un identificatore della stessa persona, collegabile a lei
// da chi ha il segreto. Va trattato come dato personale — si conserva mezz'ora
// e si pota da solo proprio per questo. Il cursore consegnato al browser,
// invece, e' un id casuale piu' una firma: da quello non si ricava niente.
// ─────────────────────────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
// v60 — LICENZA DICHIARATA E PREFERITI DELLA COMMUNITY (15/8, voce 125)
//
// Due aggiunte e una tabella, tutte idempotenti.
//
// ⚠️ `license` NON è un contratto: è la dichiarazione d'uso dell'autore, con
// «non-dichiarata» come valore predefinito e come verità di partenza per tutte
// le pubblicazioni che esistevano prima di oggi. Il patto legale vero, con la
// revisione di un legale italiano, resta materia delle voci 129 e 130: una
// colonna non può fabbricarlo.
//
// ⚠️ `favoriteCount` è denormalizzato come `copyCount`, e per lo stesso motivo:
// la galleria non deve contare le righe di un'altra tabella a ogni scheda. Il
// vincolo di verità è la chiave composta di `planner_style_publication_favorite`
// più il GREATEST(0, …) nell'aggiornamento — il contatore non può scendere
// sotto zero nemmeno se qualcuno toglie un preferito che non aveva messo.
// ─────────────────────────────────────────────────────────────────────────────
const v60 = async () => {
  await db.execute(sql`
    ALTER TABLE "planner_style_publication"
      ADD COLUMN IF NOT EXISTS "license" text NOT NULL DEFAULT 'non-dichiarata'
  `);
  await db.execute(sql`
    ALTER TABLE "planner_style_publication"
      ADD COLUMN IF NOT EXISTS "favoriteCount" integer NOT NULL DEFAULT 0
  `);
  await db.execute(sql`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
         WHERE conname = 'planner_style_publication_favorite_count_nonnegative'
      ) THEN
        ALTER TABLE "planner_style_publication"
          ADD CONSTRAINT "planner_style_publication_favorite_count_nonnegative"
          CHECK ("favoriteCount" >= 0);
      END IF;
    END $$
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "planner_style_publication_favorite" (
      "publicationId" text NOT NULL
        REFERENCES "planner_style_publication"("id") ON DELETE CASCADE,
      "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
      "createdAt" timestamp NOT NULL DEFAULT now(),
      PRIMARY KEY ("publicationId", "userId")
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "planner_style_publication_favorite_user_idx"
      ON "planner_style_publication_favorite" ("userId")
  `);
};

const v59 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "feed_scorsa" (
      "id" text PRIMARY KEY,
      "semePseudonimo" text NOT NULL,
      "sort" text NOT NULL,
      "limite" integer NOT NULL,
      "improntaFiltri" text NOT NULL,
      "epoca" integer NOT NULL,
      "versione" text NOT NULL,
      "istante" timestamp NOT NULL,
      "ordine" text NOT NULL,
      "creatoIl" timestamp NOT NULL DEFAULT now(),
      "scadeIl" timestamp NOT NULL
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "feed_scorsa_scadenza_idx"
      ON "feed_scorsa" ("scadeIl")
  `);
};

// ⚠️ NUMERATA v61, NON v59. La v59 e' la scorsa del feed (voce 38) ed e'
// gia' su main; la v60 resta libera per l'integrazione in corso della
// voce 125. Una migrazione non e' un nome: e' un POSTO nell'ordine di
// esecuzione, e due voci nello stesso posto significa che una non gira.
// ── v61 (15/8, voce 36): LE RICHIESTE DI CONTATTO ───────────────────────────
//
// Chi cerca qualcuno che disegni gli scrive da qui, e non da una casella di
// posta: il canale sta dentro Immaginia, dove ci sono il blocco e la
// segnalazione, e nessun indirizzo cambia di mano.
//
// ⚠️ L'INDICE UNICO E' PARZIALE, e la parola «parziale» e' tutta la
// migrazione. Un vincolo su (mittente, destinatario) impedirebbe di
// riscrivere a qualcuno DOPO un rifiuto o un ritiro — cioe' trasformerebbe un
// «no» di oggi in un «no» per sempre. Con `WHERE "stato" = 'in_attesa'` il
// vincolo vale solo sulle richieste APERTE: una per coppia, e le altre restano
// nello storico.
//
// Additiva e ripetibile: `IF NOT EXISTS` ovunque, nessuna riga toccata,
// nessuna colonna aggiunta a `user`.
const v61 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "richiesta_contatto" (
      "id" text PRIMARY KEY,
      "mittenteId" text NOT NULL,
      "destinatarioId" text NOT NULL,
      "motivo" text NOT NULL,
      "messaggio" text NOT NULL,
      "stato" text NOT NULL DEFAULT 'in_attesa',
      "letta" boolean NOT NULL DEFAULT false,
      "impronta" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "updatedAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "richiesta_contatto_destinatario_idx"
    ON "richiesta_contatto" ("destinatarioId", "createdAt")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "richiesta_contatto_mittente_idx"
    ON "richiesta_contatto" ("mittenteId", "createdAt")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "richiesta_contatto_impronta_idx"
    ON "richiesta_contatto" ("mittenteId", "impronta")
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "richiesta_contatto_aperta_unica"
    ON "richiesta_contatto" ("mittenteId", "destinatarioId")
    WHERE "stato" = 'in_attesa'
  `);
};

// ── v62 (18/8, voce 182): LO STORICO DELLE CORSE DI PUBBLICAZIONE ────────────
//
// Ogni pubblicazione e ogni anteprima lascia qui la sua scheda: quando ha
// iniziato e finito, chi l'ha voluta, l'esito passo per passo, le prove
// fallite col messaggio esatto, e la distinzione che il 18/8 non si poteva
// fare dal pannello — «le prove sono rosse» contro «la macchina non era in
// condizione di provare». Il log intero resta sul Linux (con la sua
// rotazione); qui arriva il testo soltanto quando il pannello lo chiede.
//
// ⚠️ UNA TABELLA A PARTE, NON `app_setting`: quella viene letta SEMPRE per
// intero (nessuna WHERE, per scelta), e un log da centinaia di kilobyte
// dentro quella tabella viaggerebbe a ogni heartbeat dell'agente. Questa
// invece si legge per riga e solo quando il pannello la apre.
//
// Additiva e ripetibile: `IF NOT EXISTS`, nessuna riga toccata.
const v62 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "publish_run" (
      "runId" text PRIMARY KEY,
      "kind" text NOT NULL,
      "mode" text NOT NULL DEFAULT '',
      "avviatoDa" text NOT NULL DEFAULT '',
      "commandId" text,
      "commit" text NOT NULL DEFAULT '',
      "ok" boolean NOT NULL DEFAULT false,
      "stato" integer,
      "classifica" text NOT NULL DEFAULT 'ignoto',
      "inizio" timestamptz,
      "fine" timestamptz,
      "durataMs" integer,
      "logLocale" text NOT NULL DEFAULT '',
      "logByte" integer NOT NULL DEFAULT 0,
      "report" jsonb NOT NULL DEFAULT '{}',
      "logTesto" text,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "publish_run_fine_idx"
    ON "publish_run" ("fine" DESC)
  `);
};

// ── v63 (25/8, voce 134 — tappa A): LA STORIA DELLE OPERAZIONI E LA PRESENZA ─
//
// Il sondaggio con fusione: ogni client manda le sue operazioni e chiede
// «cosa c'è dopo il mio orologio?». `seq` (bigserial) è quel cursore; `id` è
// l'id dell'operazione ed è UNICO, così il rinvio dopo una riconnessione
// (`ON CONFLICT DO NOTHING`) non duplica mai. La presenza è una riga per
// (progetto, utente): chi ha sondato negli ultimi 10 secondi «c'è» — nessun
// processo sveglio da nessuna parte, è la tappa A del disegno del 25/8.
//
// Additiva e ripetibile: `IF NOT EXISTS`, nessuna riga toccata.
const v63 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "project_ops" (
      "seq" bigserial PRIMARY KEY,
      "id" text NOT NULL UNIQUE,
      "projectId" text NOT NULL,
      "autore" text NOT NULL,
      "clock" integer NOT NULL,
      "oggetto" text NOT NULL,
      "campo" text NOT NULL,
      "valore" text NOT NULL,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "project_ops_project_idx"
    ON "project_ops" ("projectId", "seq")
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "project_presence" (
      "projectId" text NOT NULL,
      "userId" text NOT NULL,
      "nome" text NOT NULL DEFAULT '',
      "lastSeenAt" timestamp NOT NULL DEFAULT now(),
      PRIMARY KEY ("projectId", "userId")
    )
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v64 — LO SCONTO DELL'INVITO ALL'ANNUALE (voce 95, decisa da Marco il 28/8)
//
// Una tabella sola: chi ha ricevuto lo sconto, col codice che l'ha regalato.
// Serve alle due regole del tetto — «uno sconto per persona» (userId UNIQUE)
// e «massimo 5 amici al mese per codice» (contate per mese di calendario).
// Finche' non esiste, lo sconto non parte e nessun pagamento si guasta.
// ─────────────────────────────────────────────────────────────────────────────
const v64 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "premio_sconto" (
      "id" text PRIMARY KEY,
      "codice" text NOT NULL,
      "userId" text NOT NULL UNIQUE,
      "at" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "premio_sconto_codice_at_idx"
    ON "premio_sconto" ("codice", "at")
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v65 — LE VISITE DEI LINK CORTI (voce 249, 28/8)
//
// Una riga per (link, visitatore anonimo): il conteggio DISTINTO è il numero
// di righe — le visite uniche non si stimano da un contatore che sale. Il
// visitatore è un UUID in un cookie tecnico: nessuna identità, nessun
// tracciamento di terzi. `giorno` serve alla serie nel tempo.
// ─────────────────────────────────────────────────────────────────────────────
const v65 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "link_visita" (
      "id" text PRIMARY KEY,
      "code" text NOT NULL,
      "visitatore" text NOT NULL,
      "giorno" date NOT NULL DEFAULT now(),
      "at" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "link_visita_unica_idx"
    ON "link_visita" ("code", "visitatore", "giorno")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "link_visita_code_idx"
    ON "link_visita" ("code", "at")
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v66 — GLI STILI DI TESTO SU DATABASE (voce 245)
//
// Fin qui preset di effetto e coppie tipografiche vivevano SOLO negli array
// statici (`text-presets.ts`, `font-pairings.ts`): l'Admin non poteva crearli,
// modificarli né duplicarli. Due tabelle, una per tipo. La colonna
// "modificato" è il segnale che una riga nata built-in è stata toccata
// dall'Admin: la semina qui sotto non la riscrive MAI (ON CONFLICT DO
// NOTHING, e il flag resta come doppia guardia per chi dopo di noi aggiungesse
// un UPDATE).
//
// ⚠️ La semina legge i cataloghi con import() dinamico: questi moduli sono
// del client (usano React CSSProperties nei tipi) e non devono pesare nel
// bundle server — e la migrazione gira una volta, non a ogni richiesta.
// ─────────────────────────────────────────────────────────────────────────────
const v66 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "text_style" (
      "id" text PRIMARY KEY,
      "tipo" text NOT NULL DEFAULT 'preset',
      "nome" text NOT NULL,
      "json" text NOT NULL,
      "origine" text NOT NULL DEFAULT 'admin',
      "modificato" boolean NOT NULL DEFAULT false,
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "updatedAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "font_pairing_db" (
      "id" text PRIMARY KEY,
      "nome" text NOT NULL,
      "json" text NOT NULL,
      "origine" text NOT NULL DEFAULT 'admin',
      "modificato" boolean NOT NULL DEFAULT false,
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "updatedAt" timestamp NOT NULL DEFAULT now()
    )
  `);
  const { seminaStiliTesto } = await import("@/lib/server/stili-testo");
  const { TEXT_PRESETS } = await import("@/features/editor/utils/text-presets");
  const { FONT_PAIRINGS } = await import("@/features/editor/utils/font-pairings");
  // ⚠️ IL CONTESTO NON SI STACCA (bug in produzione, 30/8): passare
  // db.execute come funzione nuda perde il questo di drizzle e la semina
  // esplode con "reading 'dialect'". Si passa una freccia legata.
  await seminaStiliTesto((query) => db.execute(sql.raw(query)), TEXT_PRESETS, FONT_PAIRINGS);
};

// ─────────────────────────────────────────────────────────────────────────────
// v67 — IL CAMPO NOTE DEI PROGETTI (voce 242)
//
// Le immagini nate da /genera-immagini portano nel progetto la ricetta che le
// ha fatte: prompt, formato, stile, modello, tempo, chi e quando. Testo
// LIBERO della persona (nullable, mai richiesto): la migrazione aggiunge solo
// la colonna, idempotente per costruzione.
// ─────────────────────────────────────────────────────────────────────────────
const v67 = async () => {
  await db.execute(sql`
    ALTER TABLE "project" ADD COLUMN IF NOT EXISTS "note" text
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v68 — L'ULTIMO USO DEI LINK DI CONDIVISIONE (voce 248, tranche 1, 3/9)
//
// Decisione di Marco: il link editabile NON scade; la sicurezza diventa il
// pannello del proprietario, con la lista dei link sempre visibile. Senza
// questa colonna la lista e' un elenco di nomi senza un solo dato per
// decidere cosa spegnere. Colonna additiva, default nullo, nessun backfill:
// e' l'UNICA migrazione dell'incarico.
//   Si torna indietro con: ALTER TABLE "project_share_link" DROP COLUMN "lastUsedAt"
//   (e con il commit che la legge tolto: il pannello la seleziona).
// ─────────────────────────────────────────────────────────────────────────────
const v68 = async () => {
  await db.execute(sql`
    ALTER TABLE "project_share_link" ADD COLUMN IF NOT EXISTS "lastUsedAt" timestamp
  `);
};

// ─────────────────────────────────────────────────────────────────────────────
// v69 - IL REGISTRO COMPLETO DELLE GENERAZIONI (voce 117, lettera 331).
//
// `immagine_generata` (v39) è la GIACENZA: solo le immagini che il Pro
// conserva, potate a tetto per persona. Questo registro è la CRONOLOGIA:
// ogni generazione cara — Pro o gratis, riuscita o fallita — con operazione,
// modello, esito e costo stimato. APPEND-ONLY: nessuna riga si aggiorna o si
// cancella mai (la potatura non è qui: è una decisione di retention che non
// è stata presa, e finché non lo è il registro ricorda tutto).
// ─────────────────────────────────────────────────────────────────────────────
const v69 = async () => {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "generazione_ai" (
      "id" text PRIMARY KEY,
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "userId" text,
      "operazione" text NOT NULL,
      "modello" text NOT NULL,
      "esito" text NOT NULL,
      "costoStimatoEuro" double precision,
      "dettaglio" text NOT NULL DEFAULT ''
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "generazione_ai_created_idx"
    ON "generazione_ai" ("createdAt" DESC)
  `);
};

