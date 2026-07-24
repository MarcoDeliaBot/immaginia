CREATE TABLE IF NOT EXISTS "product_event" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text,
	"anonymousId" text,
	"sessionId" text NOT NULL,
	"name" text NOT NULL,
	"entityType" text,
	"entityId" text,
	"source" text,
	"rankingVersion" text,
	"position" integer,
	"properties" text,
	"occurredAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ticket" ADD COLUMN IF NOT EXISTS "roadmapPublic" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "ticket" ADD COLUMN IF NOT EXISTS "roadmapStatus" text;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "product_event_name_time_idx" ON "product_event" USING btree ("name","occurredAt");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "product_event_user_time_idx" ON "product_event" USING btree ("userId","occurredAt");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "product_event_anon_time_idx" ON "product_event" USING btree ("anonymousId","occurredAt");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "product_event_entity_time_idx" ON "product_event" USING btree ("entityType","entityId","occurredAt");
