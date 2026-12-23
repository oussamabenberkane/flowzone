CREATE TABLE "quit_days" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"client_request_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"plan_id" uuid NOT NULL,
	"day" date NOT NULL,
	"counted" boolean NOT NULL,
	"amount" double precision,
	"saved_cents" double precision,
	"saved_minutes" double precision
);
--> statement-breakpoint
CREATE TABLE "quit_moments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"client_request_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"plan_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"day" date NOT NULL,
	"occurred_at" timestamp with time zone,
	"strength" integer,
	"trigger" text,
	"helped" text,
	"amount" double precision,
	"note" text,
	"outcome" text
);
--> statement-breakpoint
CREATE TABLE "quit_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"client_request_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"type" text NOT NULL,
	"label" text NOT NULL,
	"goal" text NOT NULL,
	"limit_amount" double precision,
	"limit_unit" text,
	"limit_period" text,
	"usual_amount" double precision,
	"reasons" text DEFAULT '' NOT NULL,
	"start_date" date NOT NULL,
	"carried_days" integer DEFAULT 0 NOT NULL,
	"weekly_spend_cents" integer,
	"currency" text,
	"weekly_minutes" integer,
	"status" text DEFAULT 'active' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quit_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"client_request_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"country" text,
	"contact_name" text,
	"contact_phone" text,
	"ai_sharing" boolean DEFAULT false NOT NULL,
	"reminder_enabled" boolean DEFAULT false NOT NULL,
	"reminder_time" text DEFAULT '09:00' NOT NULL,
	"reminder_detail" boolean DEFAULT false NOT NULL,
	"show_on_today" boolean DEFAULT true NOT NULL,
	"best_free_days" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "was_note" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "quit_plan_id" uuid;--> statement-breakpoint
ALTER TABLE "quit_days" ADD CONSTRAINT "quit_days_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quit_days" ADD CONSTRAINT "quit_days_plan_id_quit_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."quit_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quit_moments" ADD CONSTRAINT "quit_moments_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quit_moments" ADD CONSTRAINT "quit_moments_plan_id_quit_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."quit_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quit_plans" ADD CONSTRAINT "quit_plans_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quit_settings" ADD CONSTRAINT "quit_settings_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "quit_days_user_client_request_uq" ON "quit_days" USING btree ("user_id","client_request_id");--> statement-breakpoint
CREATE UNIQUE INDEX "quit_days_user_plan_day_uq" ON "quit_days" USING btree ("user_id","plan_id","day");--> statement-breakpoint
CREATE UNIQUE INDEX "quit_moments_user_client_request_uq" ON "quit_moments" USING btree ("user_id","client_request_id");--> statement-breakpoint
CREATE INDEX "quit_moments_user_plan_day_idx" ON "quit_moments" USING btree ("user_id","plan_id","day");--> statement-breakpoint
CREATE UNIQUE INDEX "quit_plans_user_client_request_uq" ON "quit_plans" USING btree ("user_id","client_request_id");--> statement-breakpoint
CREATE INDEX "quit_plans_user_status_idx" ON "quit_plans" USING btree ("user_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "quit_settings_user_client_request_uq" ON "quit_settings" USING btree ("user_id","client_request_id");--> statement-breakpoint
CREATE UNIQUE INDEX "quit_settings_owner_uq" ON "quit_settings" USING btree ("user_id");--> statement-breakpoint
-- Notes become journal entries. Text, dates, links and updated_at are untouched, and was_note
-- remembers which entries they were. To undo this step:
--   UPDATE "entries" SET "kind" = 'note' WHERE "was_note";
UPDATE "entries" SET "was_note" = true, "kind" = 'journal' WHERE "kind" = 'note';
