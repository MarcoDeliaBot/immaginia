CREATE TABLE "brand_kit" (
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
CREATE TABLE "feed_scorsa" (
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
CREATE TABLE "oauth_client" (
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
CREATE TABLE "oauth_code" (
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
CREATE TABLE "oauth_token" (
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
CREATE TABLE "piano_assegnato" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"piano" text NOT NULL,
	"motivo" text,
	"assegnatoDa" text,
	"scadeIl" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE TABLE "planner_calendar_connection" (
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
	"revokedAt" timestamp
);

--> statement-breakpoint
CREATE TABLE "planner_calendar_oauth_state" (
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
CREATE TABLE "planner_calendar_snapshot" (
	"id" text PRIMARY KEY NOT NULL,
	"sourceId" text NOT NULL,
	"userId" text NOT NULL,
	"rangeFrom" text NOT NULL,
	"rangeTo" text NOT NULL,
	"eventsEncrypted" text NOT NULL,
	"eventCount" integer NOT NULL,
	"contentHash" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"expiresAt" timestamp NOT NULL
);

--> statement-breakpoint
CREATE TABLE "planner_calendar_source" (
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
	"updatedAt" timestamp DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE TABLE "planner_calendar_sync" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"sourceId" text NOT NULL,
	"status" text DEFAULT 'running' NOT NULL,
	"rangeFrom" text NOT NULL,
	"rangeTo" text NOT NULL,
	"eventCount" integer DEFAULT 0 NOT NULL,
	"error" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"finishedAt" timestamp
);

--> statement-breakpoint
CREATE TABLE "planner_document" (
	"id" text PRIMARY KEY NOT NULL,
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
	"updatedAt" timestamp DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE TABLE "planner_live_page" (
	"id" text PRIMARY KEY NOT NULL,
	"ownerId" text NOT NULL,
	"plannerDocumentId" text NOT NULL,
	"slug" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"currentRevision" integer DEFAULT 1 NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"retiredAt" timestamp
);

--> statement-breakpoint
CREATE TABLE "planner_live_revision" (
	"id" text PRIMARY KEY NOT NULL,
	"livePageId" text NOT NULL,
	"revision" integer NOT NULL,
	"snapshot" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE TABLE "planner_style_publication_copy" (
	"publicationId" text NOT NULL,
	"userId" text NOT NULL,
	"firstCopiedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "planner_style_publication_copy_publicationId_userId_pk" PRIMARY KEY("publicationId","userId")
);

--> statement-breakpoint
CREATE TABLE "planner_style_publication_favorite" (
	"publicationId" text NOT NULL,
	"userId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "planner_style_publication_favorite_publicationId_userId_pk" PRIMARY KEY("publicationId","userId")
);

--> statement-breakpoint
CREATE TABLE "planner_style_publication" (
	"id" text PRIMARY KEY NOT NULL,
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
	"withdrawnAt" timestamp
);

--> statement-breakpoint
CREATE TABLE "planner_style" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"name" text NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"style" text NOT NULL,
	"sourcePublicationId" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE TABLE "project_ops" (
	"seq" bigserial PRIMARY KEY NOT NULL,
	"id" text NOT NULL,
	"projectId" text NOT NULL,
	"autore" text NOT NULL,
	"clock" integer NOT NULL,
	"oggetto" text NOT NULL,
	"campo" text NOT NULL,
	"valore" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "project_ops_id_unique" UNIQUE("id")
);

--> statement-breakpoint
CREATE TABLE "project_presence" (
	"projectId" text NOT NULL,
	"userId" text NOT NULL,
	"nome" text DEFAULT '' NOT NULL,
	"lastSeenAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "project_presence_projectId_userId_pk" PRIMARY KEY("projectId","userId")
);

--> statement-breakpoint
CREATE TABLE "richiesta_contatto" (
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
CREATE TABLE "ticket_event" (
	"seq" bigserial PRIMARY KEY NOT NULL,
	"ticketId" text NOT NULL,
	"tipo" text NOT NULL,
	"actorId" text,
	"motivo" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE TABLE "ticket_feedback" (
	"ticketId" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"voto" text,
	"commento" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);

--> statement-breakpoint
ALTER TABLE "project_share_link" ADD COLUMN "lastUsedAt" timestamp;
--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN "note" text;
--> statement-breakpoint
ALTER TABLE "review_comment" ADD COLUMN "w" integer;
--> statement-breakpoint
ALTER TABLE "review_comment" ADD COLUMN "h" integer;
--> statement-breakpoint
ALTER TABLE "review_comment" ADD COLUMN "parentCommentId" text;
--> statement-breakpoint
ALTER TABLE "ticket_message" ADD COLUMN "bozza" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "ticket_message" ADD COLUMN "bozzaDi" text;
--> statement-breakpoint
ALTER TABLE "ticket" ADD COLUMN "roadmapTitolo" text;
--> statement-breakpoint
ALTER TABLE "planner_calendar_connection" ADD CONSTRAINT "planner_calendar_connection_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "planner_calendar_oauth_state" ADD CONSTRAINT "planner_calendar_oauth_state_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "planner_calendar_snapshot" ADD CONSTRAINT "planner_calendar_snapshot_sourceId_planner_calendar_source_id_fk" FOREIGN KEY ("sourceId") REFERENCES "public"."planner_calendar_source"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "planner_calendar_snapshot" ADD CONSTRAINT "planner_calendar_snapshot_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "planner_calendar_source" ADD CONSTRAINT "planner_calendar_source_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "planner_calendar_source" ADD CONSTRAINT "planner_calendar_source_connectionId_planner_calendar_connection_id_fk" FOREIGN KEY ("connectionId") REFERENCES "public"."planner_calendar_connection"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "planner_calendar_sync" ADD CONSTRAINT "planner_calendar_sync_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "planner_calendar_sync" ADD CONSTRAINT "planner_calendar_sync_sourceId_planner_calendar_source_id_fk" FOREIGN KEY ("sourceId") REFERENCES "public"."planner_calendar_source"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "planner_document" ADD CONSTRAINT "planner_document_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "planner_live_page" ADD CONSTRAINT "planner_live_page_ownerId_user_id_fk" FOREIGN KEY ("ownerId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "planner_live_page" ADD CONSTRAINT "planner_live_page_plannerDocumentId_planner_document_id_fk" FOREIGN KEY ("plannerDocumentId") REFERENCES "public"."planner_document"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "planner_live_revision" ADD CONSTRAINT "planner_live_revision_livePageId_planner_live_page_id_fk" FOREIGN KEY ("livePageId") REFERENCES "public"."planner_live_page"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "planner_style_publication_copy" ADD CONSTRAINT "planner_style_publication_copy_publicationId_planner_style_publication_id_fk" FOREIGN KEY ("publicationId") REFERENCES "public"."planner_style_publication"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "planner_style_publication_copy" ADD CONSTRAINT "planner_style_publication_copy_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "planner_style_publication_favorite" ADD CONSTRAINT "planner_style_publication_favorite_publicationId_planner_style_publication_id_fk" FOREIGN KEY ("publicationId") REFERENCES "public"."planner_style_publication"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "planner_style_publication_favorite" ADD CONSTRAINT "planner_style_publication_favorite_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "planner_style_publication" ADD CONSTRAINT "planner_style_publication_sourceStyleId_planner_style_id_fk" FOREIGN KEY ("sourceStyleId") REFERENCES "public"."planner_style"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "planner_style_publication" ADD CONSTRAINT "planner_style_publication_authorId_user_id_fk" FOREIGN KEY ("authorId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "planner_style" ADD CONSTRAINT "planner_style_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "feed_scorsa_scadenza_idx" ON "feed_scorsa" USING btree ("scadeIl");
--> statement-breakpoint
CREATE INDEX "oauth_client_created_idx" ON "oauth_client" USING btree ("createdAt");
--> statement-breakpoint
CREATE UNIQUE INDEX "oauth_code_hash_unique" ON "oauth_code" USING btree ("codeHash");
--> statement-breakpoint
CREATE INDEX "oauth_code_expiry_idx" ON "oauth_code" USING btree ("expiresAt");
--> statement-breakpoint
CREATE UNIQUE INDEX "oauth_token_hash_unique" ON "oauth_token" USING btree ("tokenHash");
--> statement-breakpoint
CREATE INDEX "oauth_token_owner_idx" ON "oauth_token" USING btree ("userId","clientId","kind");
--> statement-breakpoint
CREATE INDEX "oauth_token_code_idx" ON "oauth_token" USING btree ("codeId");
--> statement-breakpoint
CREATE INDEX "oauth_token_expiry_idx" ON "oauth_token" USING btree ("expiresAt");
--> statement-breakpoint
CREATE UNIQUE INDEX "planner_calendar_connection_account_idx" ON "planner_calendar_connection" USING btree ("userId","provider","providerAccountHash");
--> statement-breakpoint
CREATE INDEX "planner_calendar_connection_user_idx" ON "planner_calendar_connection" USING btree ("userId","status","updatedAt");
--> statement-breakpoint
CREATE INDEX "planner_calendar_oauth_expiry_idx" ON "planner_calendar_oauth_state" USING btree ("expiresAt");
--> statement-breakpoint
CREATE INDEX "planner_calendar_snapshot_source_idx" ON "planner_calendar_snapshot" USING btree ("sourceId","rangeFrom","rangeTo","createdAt");
--> statement-breakpoint
CREATE UNIQUE INDEX "planner_calendar_source_remote_idx" ON "planner_calendar_source" USING btree ("userId","kind","remoteRefHash");
--> statement-breakpoint
CREATE INDEX "planner_calendar_source_user_idx" ON "planner_calendar_source" USING btree ("userId","updatedAt");
--> statement-breakpoint
CREATE INDEX "planner_calendar_sync_source_idx" ON "planner_calendar_sync" USING btree ("sourceId","createdAt");
--> statement-breakpoint
CREATE INDEX "planner_document_user_deleted_updated_idx" ON "planner_document" USING btree ("userId","deletedAt","updatedAt");
--> statement-breakpoint
CREATE UNIQUE INDEX "planner_live_page_slug_idx" ON "planner_live_page" USING btree ("slug");
--> statement-breakpoint
CREATE UNIQUE INDEX "planner_live_page_document_idx" ON "planner_live_page" USING btree ("plannerDocumentId");
--> statement-breakpoint
CREATE INDEX "planner_live_page_owner_updated_idx" ON "planner_live_page" USING btree ("ownerId","updatedAt");
--> statement-breakpoint
CREATE UNIQUE INDEX "planner_live_revision_page_idx" ON "planner_live_revision" USING btree ("livePageId","revision");
--> statement-breakpoint
CREATE INDEX "planner_style_publication_favorite_user_idx" ON "planner_style_publication_favorite" USING btree ("userId");
--> statement-breakpoint
CREATE UNIQUE INDEX "planner_style_publication_source_idx" ON "planner_style_publication" USING btree ("sourceStyleId");
--> statement-breakpoint
CREATE INDEX "planner_style_publication_gallery_idx" ON "planner_style_publication" USING btree ("withdrawnAt","publishedAt");
--> statement-breakpoint
CREATE INDEX "planner_style_user_updated_idx" ON "planner_style" USING btree ("userId","updatedAt");
--> statement-breakpoint
CREATE INDEX "project_ops_project_idx" ON "project_ops" USING btree ("projectId","seq");
--> statement-breakpoint
CREATE INDEX "richiesta_contatto_destinatario_idx" ON "richiesta_contatto" USING btree ("destinatarioId","createdAt");
--> statement-breakpoint
CREATE INDEX "richiesta_contatto_mittente_idx" ON "richiesta_contatto" USING btree ("mittenteId","createdAt");
--> statement-breakpoint
CREATE INDEX "richiesta_contatto_impronta_idx" ON "richiesta_contatto" USING btree ("mittenteId","impronta");
--> statement-breakpoint
CREATE UNIQUE INDEX "richiesta_contatto_aperta_unica" ON "richiesta_contatto" USING btree ("mittenteId","destinatarioId") WHERE "stato" = 'in_attesa';
--> statement-breakpoint
CREATE INDEX "ticket_event_ticket_idx" ON "ticket_event" USING btree ("ticketId","seq");
--> statement-breakpoint
CREATE INDEX "ticket_feedback_user_idx" ON "ticket_feedback" USING btree ("userId","createdAt");
