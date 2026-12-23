ALTER TABLE "habitat_credits" ADD COLUMN "xp" integer DEFAULT 10 NOT NULL;--> statement-breakpoint
ALTER TABLE "workspace_preferences" ADD COLUMN "progress_chosen_at" timestamp with time zone;