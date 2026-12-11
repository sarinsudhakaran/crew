ALTER TABLE "shoots" ADD COLUMN "dispute_by" text;--> statement-breakpoint
ALTER TABLE "shoots" ADD COLUMN "dispute_reason" text;--> statement-breakpoint
ALTER TABLE "shoots" ADD COLUMN "disputed_at" timestamp with time zone;