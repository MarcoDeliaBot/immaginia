CREATE TABLE IF NOT EXISTS "social_report" (
	"id" text PRIMARY KEY NOT NULL,
	"reporterId" text NOT NULL,
	"targetType" text NOT NULL,
	"targetId" text NOT NULL,
	"reason" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "user_safety" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"targetUserId" text NOT NULL,
	"kind" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "social_report_unique" ON "social_report" USING btree ("reporterId","targetType","targetId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "social_report_target_idx" ON "social_report" USING btree ("targetType","targetId");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "user_safety_unique" ON "user_safety" USING btree ("userId","targetUserId","kind");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "user_safety_target_idx" ON "user_safety" USING btree ("targetUserId","kind");
