CREATE TABLE "asset_kits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity_id" uuid NOT NULL,
	"is_recursive" boolean DEFAULT true NOT NULL,
	"code" varchar(40) NOT NULL,
	"name" varchar(180) NOT NULL,
	"description" text,
	"items" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "asset_kits_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "asset_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity_id" uuid NOT NULL,
	"request_number" varchar(60) NOT NULL,
	"request_type" varchar(30) DEFAULT 'asset' NOT NULL,
	"requester_id" uuid,
	"requester_name" varchar(150) NOT NULL,
	"requester_email" varchar(255) NOT NULL,
	"product_model_id" uuid,
	"consumable_id" uuid,
	"item_name" varchar(200) NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"reason" text NOT NULL,
	"status_code" varchar(30) DEFAULT 'PENDING' NOT NULL,
	"reviewed_by_name" varchar(150),
	"reviewed_at" timestamp with time zone,
	"review_notes" text,
	"linked_bast_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "asset_requests_request_number_unique" UNIQUE("request_number"),
	CONSTRAINT "chk_asset_request_qty" CHECK ("asset_requests"."quantity" > 0)
);
--> statement-breakpoint
ALTER TABLE "assets" ADD COLUMN "depreciation_id" uuid;--> statement-breakpoint
ALTER TABLE "component_installations" ADD COLUMN "detached_at" date;--> statement-breakpoint
ALTER TABLE "license_seats" ADD COLUMN "previous_assignee_name" varchar(180);--> statement-breakpoint
ALTER TABLE "license_seats" ADD COLUMN "previous_assigned_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "bast_documents" ADD COLUMN "expected_return_date" date;--> statement-breakpoint
ALTER TABLE "asset_kits" ADD CONSTRAINT "asset_kits_entity_id_entities_id_fk" FOREIGN KEY ("entity_id") REFERENCES "public"."entities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_requests" ADD CONSTRAINT "asset_requests_entity_id_entities_id_fk" FOREIGN KEY ("entity_id") REFERENCES "public"."entities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_requests" ADD CONSTRAINT "asset_requests_requester_id_users_id_fk" FOREIGN KEY ("requester_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_requests" ADD CONSTRAINT "asset_requests_product_model_id_asset_models_id_fk" FOREIGN KEY ("product_model_id") REFERENCES "public"."asset_models"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_requests" ADD CONSTRAINT "asset_requests_consumable_id_consumables_id_fk" FOREIGN KEY ("consumable_id") REFERENCES "public"."consumables"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_requests" ADD CONSTRAINT "asset_requests_linked_bast_id_bast_documents_id_fk" FOREIGN KEY ("linked_bast_id") REFERENCES "public"."bast_documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assets" ADD CONSTRAINT "assets_depreciation_id_depreciation_rules_id_fk" FOREIGN KEY ("depreciation_id") REFERENCES "public"."depreciation_rules"("id") ON DELETE set null ON UPDATE no action;