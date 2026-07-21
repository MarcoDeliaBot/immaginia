CREATE TABLE IF NOT EXISTS "ticket_message" (
	"id" text PRIMARY KEY NOT NULL,
	"ticketId" text NOT NULL,
	"authorId" text,
	"fromAdmin" boolean DEFAULT false NOT NULL,
	"text" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "ticket" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text,
	"email" text,
	"subject" text NOT NULL,
	"category" text DEFAULT 'altro' NOT NULL,
	"status" text DEFAULT 'aperto' NOT NULL,
	"priority" text DEFAULT 'media' NOT NULL,
	"assigneeId" text,
	"source" text DEFAULT 'supporto' NOT NULL,
	"refId" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ticket_message_idx" ON "ticket_message" USING btree ("ticketId","createdAt");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ticket_user_idx" ON "ticket" USING btree ("userId","updatedAt");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ticket_queue_idx" ON "ticket" USING btree ("status","priority","updatedAt");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "ticket_source_unique" ON "ticket" USING btree ("source","refId");
