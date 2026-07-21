CREATE TABLE "api_token" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"name" text NOT NULL,
	"prefix" text NOT NULL,
	"tokenHash" text NOT NULL,
	"scopes" text NOT NULL,
	"expiresAt" timestamp NOT NULL,
	"lastUsedAt" timestamp,
	"revokedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "project_command_queue" (
	"id" text PRIMARY KEY NOT NULL,
	"projectId" text NOT NULL,
	"userId" text NOT NULL,
	"tokenId" text,
	"batch" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"result" text,
	"claimedBy" text,
	"attempts" integer DEFAULT 0 NOT NULL,
	"claimedAt" timestamp,
	"completedAt" timestamp,
	"expiresAt" timestamp NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "api_token_user_idx" ON "api_token" USING btree ("userId","createdAt");--> statement-breakpoint
CREATE UNIQUE INDEX "api_token_hash_unique" ON "api_token" USING btree ("tokenHash");--> statement-breakpoint
CREATE INDEX "project_command_pending_idx" ON "project_command_queue" USING btree ("userId","projectId","status","createdAt");--> statement-breakpoint
CREATE INDEX "project_command_token_idx" ON "project_command_queue" USING btree ("tokenId","createdAt");