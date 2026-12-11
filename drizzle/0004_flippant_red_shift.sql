CREATE TABLE "focus_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"client_request_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"session_id" text NOT NULL,
	"task_id" text NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"last_seen_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone,
	"state" text NOT NULL,
	"active_ms" integer DEFAULT 0 NOT NULL,
	"day" date NOT NULL,
	"day_active_ms" integer DEFAULT 0 NOT NULL,
	"sequence" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "habitat_credits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"client_request_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"day" date NOT NULL,
	"source" text NOT NULL,
	"event_key" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workspace_completion_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"client_request_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"event_key" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workspace_preferences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"client_request_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"preferences" jsonb NOT NULL,
	"focus_started_at" timestamp with time zone,
	"focus_until" timestamp with time zone,
	"writing_until" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "workspace_suggestion_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"client_request_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"day" date NOT NULL,
	"slot" integer NOT NULL,
	"task_id" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "focus_sessions" ADD CONSTRAINT "focus_sessions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "habitat_credits" ADD CONSTRAINT "habitat_credits_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_completion_events" ADD CONSTRAINT "workspace_completion_events_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_preferences" ADD CONSTRAINT "workspace_preferences_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_suggestion_log" ADD CONSTRAINT "workspace_suggestion_log_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "focus_sessions_user_client_request_uq" ON "focus_sessions" USING btree ("user_id","client_request_id");--> statement-breakpoint
CREATE UNIQUE INDEX "focus_sessions_owner_session_uq" ON "focus_sessions" USING btree ("user_id","session_id");--> statement-breakpoint
CREATE UNIQUE INDEX "habitat_credits_user_client_request_uq" ON "habitat_credits" USING btree ("user_id","client_request_id");--> statement-breakpoint
CREATE UNIQUE INDEX "habitat_credits_owner_day_uq" ON "habitat_credits" USING btree ("user_id","day");--> statement-breakpoint
CREATE UNIQUE INDEX "habitat_credits_owner_event_uq" ON "habitat_credits" USING btree ("user_id","event_key");--> statement-breakpoint
CREATE UNIQUE INDEX "workspace_completion_events_user_client_request_uq" ON "workspace_completion_events" USING btree ("user_id","client_request_id");--> statement-breakpoint
CREATE UNIQUE INDEX "workspace_completion_events_owner_key_uq" ON "workspace_completion_events" USING btree ("user_id","event_key");--> statement-breakpoint
CREATE UNIQUE INDEX "workspace_preferences_user_client_request_uq" ON "workspace_preferences" USING btree ("user_id","client_request_id");--> statement-breakpoint
CREATE UNIQUE INDEX "workspace_preferences_owner_uq" ON "workspace_preferences" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "workspace_suggestion_log_user_client_request_uq" ON "workspace_suggestion_log" USING btree ("user_id","client_request_id");--> statement-breakpoint
CREATE UNIQUE INDEX "workspace_suggestion_log_owner_slot_uq" ON "workspace_suggestion_log" USING btree ("user_id","day","slot");