CREATE TABLE IF NOT EXISTS "activity_log" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"action" text NOT NULL,
	"targetId" text,
	"meta" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "collection_item" (
	"id" text PRIMARY KEY NOT NULL,
	"collectionId" text NOT NULL,
	"designId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "collection" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"name" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "comment_report" (
	"id" text PRIMARY KEY NOT NULL,
	"commentId" text NOT NULL,
	"userId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "design_comment" (
	"id" text PRIMARY KEY NOT NULL,
	"designId" text NOT NULL,
	"userId" text NOT NULL,
	"text" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "design_like" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"projectId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "feedback" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text,
	"email" text,
	"message" text NOT NULL,
	"page" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "folder" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"name" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "follow" (
	"id" text PRIMARY KEY NOT NULL,
	"followerId" text NOT NULL,
	"followingId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "friendship" (
	"id" text PRIMARY KEY NOT NULL,
	"requesterId" text NOT NULL,
	"addresseeId" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "message" (
	"id" text PRIMARY KEY NOT NULL,
	"senderId" text NOT NULL,
	"recipientId" text NOT NULL,
	"text" text NOT NULL,
	"read" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "notification" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"type" text NOT NULL,
	"actorId" text,
	"targetId" text,
	"meta" text,
	"read" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "project_note" (
	"id" text PRIMARY KEY NOT NULL,
	"projectId" text NOT NULL,
	"userId" text NOT NULL,
	"text" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "public_design" (
	"id" text PRIMARY KEY NOT NULL,
	"projectId" text NOT NULL,
	"userId" text NOT NULL,
	"title" text NOT NULL,
	"thumbnailUrl" text,
	"json" text NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"likeCount" integer DEFAULT 0 NOT NULL,
	"useCount" integer DEFAULT 0 NOT NULL,
	"tags" text,
	"publishedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "public_design_projectId_unique" UNIQUE("projectId")
);
--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN IF NOT EXISTS "archived" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN IF NOT EXISTS "folderId" text;--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN IF NOT EXISTS "starred" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN IF NOT EXISTS "deletedAt" timestamp;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "collection_item_unique" ON "collection_item" USING btree ("collectionId","designId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "collection_user_idx" ON "collection" USING btree ("userId");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "comment_report_unique" ON "comment_report" USING btree ("commentId","userId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "design_comment_idx" ON "design_comment" USING btree ("designId","createdAt");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "design_like_unique" ON "design_like" USING btree ("userId","projectId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "design_like_project_idx" ON "design_like" USING btree ("projectId");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "follow_unique" ON "follow" USING btree ("followerId","followingId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "follow_following_idx" ON "follow" USING btree ("followingId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "follow_follower_idx" ON "follow" USING btree ("followerId");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "friendship_pair" ON "friendship" USING btree ("requesterId","addresseeId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "friendship_addressee_idx" ON "friendship" USING btree ("addresseeId","status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "message_recipient_idx" ON "message" USING btree ("recipientId","createdAt");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "message_sender_idx" ON "message" USING btree ("senderId","createdAt");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "notification_idx" ON "notification" USING btree ("userId","createdAt");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "project_note_idx" ON "project_note" USING btree ("userId","projectId","createdAt");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "user_email_unique" ON "user" USING btree (lower("email"));
