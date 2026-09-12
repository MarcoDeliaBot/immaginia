-- 0012 · incarico 194 T3a (lettera 257): LO SNAPSHOT ASSORBE LE TABELLE GIÀ DICHIARATE.
-- `schema.ts` prende la forma della produzione (fotografia dell'8/9, baseline
-- 2026-09-08): le 23 tabelle che `generate` voleva ricreare, le 8 colonne
-- addizionali, `quota_persona` (indietro di una migrazione) e le tre D4
-- (`consumo_ai_giorno` 0008, `moderation_action` 0009, `immagine_generata` 0011)
-- dichiarate per non lasciare la T3b a metà. D2: i cinque id dei planner prendono
-- `default gen_random_uuid()::text`; D3: vincoli, indici e chiavi portano i nomi
-- di produzione (`*_fkey`, `*_pkey`, `project_ops_id_key`, i 20 CHECK).
-- EFFETTO ZERO in produzione (G1): qui tutto è `IF NOT EXISTS` o guardato per
-- nome in `pg_constraint`, perché in produzione questi oggetti esistono già,
-- nati dal bootstrap B/C e dalle 0008-0011 applicate sul vivo. Sul banco vuoto
-- le stesse istruzioni creano davvero le tabelle.
-- Tutte idempotenti. Applicate dal migratore 194 col registro delle ricevute.
CREATE TABLE IF NOT EXISTS "brand_kit" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"attivo" boolean DEFAULT false NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"logoUrl" text,
	"colors" text DEFAULT '[]' NOT NULL,
	"fontHeading" text,
	"fontBody" text,
	"contactEmail" text,
	"contactPhone" text,
	"contactSite" text,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "consumo_ai_giorno" (
	"userId" text NOT NULL,
	"giorno" text NOT NULL,
	"operazione" text NOT NULL,
	"n" integer DEFAULT 0 NOT NULL,
	"aggiornatoIl" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "consumo_ai_giorno_pkey" PRIMARY KEY("userId","giorno","operazione")
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "feed_scorsa" (
	"id" text PRIMARY KEY NOT NULL,
	"semePseudonimo" text NOT NULL,
	"sort" text NOT NULL,
	"limite" integer NOT NULL,
	"improntaFiltri" text NOT NULL,
	"epoca" integer NOT NULL,
	"versione" text NOT NULL,
	"istante" timestamp NOT NULL,
	"ordine" text NOT NULL,
	"creatoIl" timestamp DEFAULT now() NOT NULL,
	"scadeIl" timestamp NOT NULL
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "immagine_generata" (
	"chiave" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"prompt" text DEFAULT '' NOT NULL,
	"width" integer DEFAULT 0 NOT NULL,
	"height" integer DEFAULT 0 NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"rimossaIl" timestamp,
	"pesoByte" integer
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "moderation_action" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"azione" text NOT NULL,
	"motivo" text,
	"fino" timestamp,
	"attoreId" text,
	"propostoDa" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "oauth_client" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"secretHash" text,
	"redirectUris" text NOT NULL,
	"scopes" text NOT NULL,
	"tokenEndpointAuthMethod" text DEFAULT 'none' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"lastUsedAt" timestamp
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "oauth_code" (
	"id" text PRIMARY KEY NOT NULL,
	"codeHash" text NOT NULL,
	"clientId" text NOT NULL,
	"userId" text NOT NULL,
	"redirectUri" text NOT NULL,
	"scopes" text NOT NULL,
	"codeChallenge" text NOT NULL,
	"codeChallengeMethod" text NOT NULL,
	"resource" text,
	"expiresAt" timestamp NOT NULL,
	"usedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "oauth_token" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"tokenHash" text NOT NULL,
	"clientId" text NOT NULL,
	"userId" text NOT NULL,
	"scopes" text NOT NULL,
	"resource" text,
	"codeId" text,
	"replacedBy" text,
	"expiresAt" timestamp NOT NULL,
	"revokedAt" timestamp,
	"lastUsedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "piano_assegnato" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"piano" text NOT NULL,
	"motivo" text,
	"assegnatoDa" text,
	"scadeIl" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "planner_calendar_connection" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"provider" text NOT NULL,
	"providerAccountHash" text NOT NULL,
	"label" text NOT NULL,
	"accessTokenEncrypted" text NOT NULL,
	"refreshTokenEncrypted" text DEFAULT '' NOT NULL,
	"accessTokenExpiresAt" timestamp NOT NULL,
	"scopes" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"revokedAt" timestamp,
	CONSTRAINT "planner_calendar_connection_provider" CHECK ("provider" = 'google'),
	CONSTRAINT "planner_calendar_connection_status" CHECK ("status" = ANY (ARRAY['active', 'revoked', 'error']))
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "planner_calendar_oauth_state" (
	"stateHash" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"connectionId" text NOT NULL,
	"verifierEncrypted" text NOT NULL,
	"returnTo" text DEFAULT '/dashboard' NOT NULL,
	"expiresAt" timestamp NOT NULL,
	"usedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "planner_calendar_snapshot" (
	"id" text PRIMARY KEY NOT NULL,
	"sourceId" text NOT NULL,
	"userId" text NOT NULL,
	"rangeFrom" text NOT NULL,
	"rangeTo" text NOT NULL,
	"eventsEncrypted" text NOT NULL,
	"eventCount" integer NOT NULL,
	"contentHash" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"expiresAt" timestamp NOT NULL,
	CONSTRAINT "planner_calendar_snapshot_count" CHECK ("eventCount" >= 0 AND "eventCount" <= 1500)
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "planner_calendar_source" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"connectionId" text,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"color" text,
	"timeZone" text,
	"privacy" text DEFAULT 'details' NOT NULL,
	"remoteRefEncrypted" text DEFAULT '' NOT NULL,
	"remoteRefHash" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"syncCursorEncrypted" text DEFAULT '' NOT NULL,
	"syncStatus" text DEFAULT 'ready' NOT NULL,
	"lastSyncedAt" timestamp,
	"lastError" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "planner_calendar_source_kind" CHECK ("kind" = ANY (ARRAY['google', 'ics-upload', 'ics-feed'])),
	CONSTRAINT "planner_calendar_source_privacy" CHECK ("privacy" = ANY (ARRAY['details', 'busy'])),
	CONSTRAINT "planner_calendar_source_status" CHECK ("syncStatus" = ANY (ARRAY['ready', 'syncing', 'error']))
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "planner_calendar_sync" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"sourceId" text NOT NULL,
	"status" text DEFAULT 'running' NOT NULL,
	"rangeFrom" text NOT NULL,
	"rangeTo" text NOT NULL,
	"eventCount" integer DEFAULT 0 NOT NULL,
	"error" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"finishedAt" timestamp,
	CONSTRAINT "planner_calendar_sync_count" CHECK ("eventCount" >= 0 AND "eventCount" <= 1500),
	CONSTRAINT "planner_calendar_sync_status" CHECK ("status" = ANY (ARRAY['running', 'success', 'error']))
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "planner_document" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"userId" text NOT NULL,
	"name" text NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"schemaVersion" integer DEFAULT 1 NOT NULL,
	"document" text NOT NULL,
	"documentHash" text NOT NULL,
	"pageCount" integer NOT NULL,
	"profile" text NOT NULL,
	"format" text NOT NULL,
	"family" text NOT NULL,
	"thumbnailUrl" text,
	"sourceCatalogId" text,
	"sourceCatalogVersion" integer,
	"deletedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "planner_document_revision_positive" CHECK ("revision" > 0),
	CONSTRAINT "planner_document_schema_version_positive" CHECK ("schemaVersion" > 0),
	CONSTRAINT "planner_document_page_count" CHECK ("pageCount" >= 1 AND "pageCount" <= 500),
	CONSTRAINT "planner_document_catalog_version_positive" CHECK ("sourceCatalogVersion" IS NULL OR "sourceCatalogVersion" > 0)
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "planner_live_page" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"ownerId" text NOT NULL,
	"plannerDocumentId" text NOT NULL,
	"slug" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"currentRevision" integer DEFAULT 1 NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"retiredAt" timestamp,
	CONSTRAINT "planner_live_page_revision_positive" CHECK ("currentRevision" > 0),
	CONSTRAINT "planner_live_page_status_valid" CHECK ("status" = ANY (ARRAY['active', 'retired']))
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "planner_live_revision" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"livePageId" text NOT NULL,
	"revision" integer NOT NULL,
	"snapshot" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "planner_live_revision_positive" CHECK ("revision" > 0)
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "planner_style_publication_copy" (
	"publicationId" text NOT NULL,
	"userId" text NOT NULL,
	"firstCopiedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "planner_style_publication_copy_pkey" PRIMARY KEY("publicationId","userId")
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "planner_style_publication_favorite" (
	"publicationId" text NOT NULL,
	"userId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "planner_style_publication_favorite_pkey" PRIMARY KEY("publicationId","userId")
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "planner_style_publication" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"sourceStyleId" text NOT NULL,
	"authorId" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"license" text DEFAULT 'non-dichiarata' NOT NULL,
	"style" text NOT NULL,
	"snapshotRevision" integer NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"copyCount" integer DEFAULT 0 NOT NULL,
	"favoriteCount" integer DEFAULT 0 NOT NULL,
	"publishedAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"withdrawnAt" timestamp,
	CONSTRAINT "planner_style_publication_revision_positive" CHECK ("revision" > 0),
	CONSTRAINT "planner_style_publication_snapshot_revision_positive" CHECK ("snapshotRevision" > 0),
	CONSTRAINT "planner_style_publication_copy_count_nonnegative" CHECK ("copyCount" >= 0),
	CONSTRAINT "planner_style_publication_favorite_count_nonnegative" CHECK ("favoriteCount" >= 0)
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "planner_style" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"userId" text NOT NULL,
	"name" text NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"style" text NOT NULL,
	"sourcePublicationId" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "planner_style_revision_positive" CHECK ("revision" > 0)
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "project_ops" (
	"seq" bigserial PRIMARY KEY NOT NULL,
	"id" text NOT NULL,
	"projectId" text NOT NULL,
	"autore" text NOT NULL,
	"clock" integer NOT NULL,
	"oggetto" text NOT NULL,
	"campo" text NOT NULL,
	"valore" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "project_ops_id_key" UNIQUE("id")
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "project_presence" (
	"projectId" text NOT NULL,
	"userId" text NOT NULL,
	"nome" text DEFAULT '' NOT NULL,
	"lastSeenAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "project_presence_pkey" PRIMARY KEY("projectId","userId")
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "quota_persona" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"tipo" text NOT NULL,
	"unita" integer,
	"motivo" text NOT NULL,
	"attoreId" text,
	"scadeIl" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "richiesta_contatto" (
	"id" text PRIMARY KEY NOT NULL,
	"mittenteId" text NOT NULL,
	"destinatarioId" text NOT NULL,
	"motivo" text NOT NULL,
	"messaggio" text NOT NULL,
	"stato" text DEFAULT 'in_attesa' NOT NULL,
	"letta" boolean DEFAULT false NOT NULL,
	"impronta" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "ticket_event" (
	"seq" bigserial PRIMARY KEY NOT NULL,
	"ticketId" text NOT NULL,
	"tipo" text NOT NULL,
	"actorId" text,
	"motivo" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "ticket_feedback" (
	"ticketId" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"voto" text,
	"commento" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);

--> statement-breakpoint
ALTER TABLE "project_share_link" ADD COLUMN IF NOT EXISTS "lastUsedAt" timestamp;
--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN IF NOT EXISTS "note" text;
--> statement-breakpoint
ALTER TABLE "review_comment" ADD COLUMN IF NOT EXISTS "w" integer;
--> statement-breakpoint
ALTER TABLE "review_comment" ADD COLUMN IF NOT EXISTS "h" integer;
--> statement-breakpoint
ALTER TABLE "review_comment" ADD COLUMN IF NOT EXISTS "parentCommentId" text;
--> statement-breakpoint
ALTER TABLE "ticket_message" ADD COLUMN IF NOT EXISTS "bozza" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "ticket_message" ADD COLUMN IF NOT EXISTS "bozzaDi" text;
--> statement-breakpoint
ALTER TABLE "ticket" ADD COLUMN IF NOT EXISTS "roadmapTitolo" text;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planner_calendar_connection_userId_fkey' AND conrelid = 'public.planner_calendar_connection'::regclass) THEN
    ALTER TABLE "planner_calendar_connection" ADD CONSTRAINT "planner_calendar_connection_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planner_calendar_oauth_state_userId_fkey' AND conrelid = 'public.planner_calendar_oauth_state'::regclass) THEN
    ALTER TABLE "planner_calendar_oauth_state" ADD CONSTRAINT "planner_calendar_oauth_state_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planner_calendar_snapshot_sourceId_fkey' AND conrelid = 'public.planner_calendar_snapshot'::regclass) THEN
    ALTER TABLE "planner_calendar_snapshot" ADD CONSTRAINT "planner_calendar_snapshot_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "public"."planner_calendar_source"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planner_calendar_snapshot_userId_fkey' AND conrelid = 'public.planner_calendar_snapshot'::regclass) THEN
    ALTER TABLE "planner_calendar_snapshot" ADD CONSTRAINT "planner_calendar_snapshot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planner_calendar_source_userId_fkey' AND conrelid = 'public.planner_calendar_source'::regclass) THEN
    ALTER TABLE "planner_calendar_source" ADD CONSTRAINT "planner_calendar_source_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planner_calendar_source_connectionId_fkey' AND conrelid = 'public.planner_calendar_source'::regclass) THEN
    ALTER TABLE "planner_calendar_source" ADD CONSTRAINT "planner_calendar_source_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "public"."planner_calendar_connection"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planner_calendar_sync_userId_fkey' AND conrelid = 'public.planner_calendar_sync'::regclass) THEN
    ALTER TABLE "planner_calendar_sync" ADD CONSTRAINT "planner_calendar_sync_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planner_calendar_sync_sourceId_fkey' AND conrelid = 'public.planner_calendar_sync'::regclass) THEN
    ALTER TABLE "planner_calendar_sync" ADD CONSTRAINT "planner_calendar_sync_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "public"."planner_calendar_source"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planner_document_userId_fkey' AND conrelid = 'public.planner_document'::regclass) THEN
    ALTER TABLE "planner_document" ADD CONSTRAINT "planner_document_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planner_live_page_ownerId_fkey' AND conrelid = 'public.planner_live_page'::regclass) THEN
    ALTER TABLE "planner_live_page" ADD CONSTRAINT "planner_live_page_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planner_live_page_plannerDocumentId_fkey' AND conrelid = 'public.planner_live_page'::regclass) THEN
    ALTER TABLE "planner_live_page" ADD CONSTRAINT "planner_live_page_plannerDocumentId_fkey" FOREIGN KEY ("plannerDocumentId") REFERENCES "public"."planner_document"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planner_live_revision_livePageId_fkey' AND conrelid = 'public.planner_live_revision'::regclass) THEN
    ALTER TABLE "planner_live_revision" ADD CONSTRAINT "planner_live_revision_livePageId_fkey" FOREIGN KEY ("livePageId") REFERENCES "public"."planner_live_page"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planner_style_publication_copy_publicationId_fkey' AND conrelid = 'public.planner_style_publication_copy'::regclass) THEN
    ALTER TABLE "planner_style_publication_copy" ADD CONSTRAINT "planner_style_publication_copy_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "public"."planner_style_publication"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planner_style_publication_copy_userId_fkey' AND conrelid = 'public.planner_style_publication_copy'::regclass) THEN
    ALTER TABLE "planner_style_publication_copy" ADD CONSTRAINT "planner_style_publication_copy_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planner_style_publication_favorite_publicationId_fkey' AND conrelid = 'public.planner_style_publication_favorite'::regclass) THEN
    ALTER TABLE "planner_style_publication_favorite" ADD CONSTRAINT "planner_style_publication_favorite_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "public"."planner_style_publication"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planner_style_publication_favorite_userId_fkey' AND conrelid = 'public.planner_style_publication_favorite'::regclass) THEN
    ALTER TABLE "planner_style_publication_favorite" ADD CONSTRAINT "planner_style_publication_favorite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planner_style_publication_sourceStyleId_fkey' AND conrelid = 'public.planner_style_publication'::regclass) THEN
    ALTER TABLE "planner_style_publication" ADD CONSTRAINT "planner_style_publication_sourceStyleId_fkey" FOREIGN KEY ("sourceStyleId") REFERENCES "public"."planner_style"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planner_style_publication_authorId_fkey' AND conrelid = 'public.planner_style_publication'::regclass) THEN
    ALTER TABLE "planner_style_publication" ADD CONSTRAINT "planner_style_publication_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planner_style_userId_fkey' AND conrelid = 'public.planner_style'::regclass) THEN
    ALTER TABLE "planner_style" ADD CONSTRAINT "planner_style_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "brand_kit_user_idx" ON "brand_kit" USING btree ("userId");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "consumo_ai_giorno_giorno_idx" ON "consumo_ai_giorno" USING btree ("giorno");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "feed_scorsa_scadenza_idx" ON "feed_scorsa" USING btree ("scadeIl");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "immagine_generata_user_idx" ON "immagine_generata" USING btree ("userId","createdAt" DESC NULLS FIRST);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "moderation_action_user_idx" ON "moderation_action" USING btree ("userId","createdAt" DESC NULLS FIRST);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "oauth_client_created_idx" ON "oauth_client" USING btree ("createdAt");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "oauth_code_hash_unique" ON "oauth_code" USING btree ("codeHash");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "oauth_code_expiry_idx" ON "oauth_code" USING btree ("expiresAt");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "oauth_token_hash_unique" ON "oauth_token" USING btree ("tokenHash");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "oauth_token_owner_idx" ON "oauth_token" USING btree ("userId","clientId","kind");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "oauth_token_code_idx" ON "oauth_token" USING btree ("codeId");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "oauth_token_expiry_idx" ON "oauth_token" USING btree ("expiresAt");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "piano_assegnato_user_idx" ON "piano_assegnato" USING btree ("userId","createdAt" DESC NULLS FIRST);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "planner_calendar_connection_account_idx" ON "planner_calendar_connection" USING btree ("userId","provider","providerAccountHash");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "planner_calendar_connection_user_idx" ON "planner_calendar_connection" USING btree ("userId","status","updatedAt");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "planner_calendar_oauth_expiry_idx" ON "planner_calendar_oauth_state" USING btree ("expiresAt");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "planner_calendar_snapshot_source_idx" ON "planner_calendar_snapshot" USING btree ("sourceId","rangeFrom","rangeTo","createdAt");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "planner_calendar_source_remote_idx" ON "planner_calendar_source" USING btree ("userId","kind","remoteRefHash");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "planner_calendar_source_user_idx" ON "planner_calendar_source" USING btree ("userId","updatedAt");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "planner_calendar_sync_source_idx" ON "planner_calendar_sync" USING btree ("sourceId","createdAt");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "planner_document_user_deleted_updated_idx" ON "planner_document" USING btree ("userId","deletedAt","updatedAt");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "planner_live_page_slug_idx" ON "planner_live_page" USING btree ("slug");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "planner_live_page_document_idx" ON "planner_live_page" USING btree ("plannerDocumentId");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "planner_live_page_owner_updated_idx" ON "planner_live_page" USING btree ("ownerId","updatedAt");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "planner_live_revision_page_idx" ON "planner_live_revision" USING btree ("livePageId","revision");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "planner_style_publication_favorite_user_idx" ON "planner_style_publication_favorite" USING btree ("userId");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "planner_style_publication_source_idx" ON "planner_style_publication" USING btree ("sourceStyleId");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "planner_style_publication_gallery_idx" ON "planner_style_publication" USING btree ("withdrawnAt","publishedAt");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "planner_style_user_updated_idx" ON "planner_style" USING btree ("userId","updatedAt");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "project_ops_project_idx" ON "project_ops" USING btree ("projectId","seq");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "quota_persona_user_idx" ON "quota_persona" USING btree ("userId","createdAt" DESC NULLS FIRST);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "richiesta_contatto_destinatario_idx" ON "richiesta_contatto" USING btree ("destinatarioId","createdAt");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "richiesta_contatto_mittente_idx" ON "richiesta_contatto" USING btree ("mittenteId","createdAt");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "richiesta_contatto_impronta_idx" ON "richiesta_contatto" USING btree ("mittenteId","impronta");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "richiesta_contatto_aperta_unica" ON "richiesta_contatto" USING btree ("mittenteId","destinatarioId") WHERE "stato" = 'in_attesa';
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ticket_event_ticket_idx" ON "ticket_event" USING btree ("ticketId","seq");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ticket_feedback_user_idx" ON "ticket_feedback" USING btree ("userId","createdAt");
