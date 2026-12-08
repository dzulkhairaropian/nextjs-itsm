CREATE TABLE "audit_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity_id" uuid,
	"actor_user_id" uuid,
	"source" varchar(30) DEFAULT 'web' NOT NULL,
	"user_agent" text,
	"ip_address" "inet",
	"action_type" varchar(60) NOT NULL,
	"item_type" varchar(60) NOT NULL,
	"item_id" uuid NOT NULL,
	"target_type" varchar(60),
	"target_id" uuid,
	"diff_meta" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_entity_id_entities_id_fk" FOREIGN KEY ("entity_id") REFERENCES "public"."entities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_audit_item" ON "audit_events" USING btree ("item_type","item_id","occurred_at");--> statement-breakpoint
CREATE INDEX "idx_audit_time" ON "audit_events" USING btree ("occurred_at");