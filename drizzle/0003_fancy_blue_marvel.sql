CREATE TABLE IF NOT EXISTS "project_review_state" (
	"projectId" text PRIMARY KEY NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"actorName" text,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "project_share_link" (
	"id" text PRIMARY KEY NOT NULL,
	"projectId" text NOT NULL,
	"userId" text NOT NULL,
	"tokenHash" text NOT NULL,
	"role" text DEFAULT 'commenter' NOT NULL,
	"expiresAt" timestamp NOT NULL,
	"revokedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "project_share_link_tokenHash_unique" UNIQUE("tokenHash")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "project_version" (
	"id" text PRIMARY KEY NOT NULL,
	"projectId" text NOT NULL,
	"userId" text NOT NULL,
	"name" text NOT NULL,
	"json" text NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"thumbnailUrl" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "review_comment" (
	"id" text PRIMARY KEY NOT NULL,
	"projectId" text NOT NULL,
	"shareId" text NOT NULL,
	"authorId" text,
	"guestName" text,
	"text" text NOT NULL,
	"x" integer,
	"y" integer,
	"pageId" text,
	"elementId" text,
	"status" text DEFAULT 'open' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "project_share_project_idx" ON "project_share_link" USING btree ("projectId","createdAt");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "project_version_idx" ON "project_version" USING btree ("projectId","createdAt");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "review_comment_project_idx" ON "review_comment" USING btree ("projectId","createdAt");
