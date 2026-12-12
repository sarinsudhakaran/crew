CREATE TYPE "public"."role_id" AS ENUM('studio', 'photo', 'mua', 'gear', 'assist');--> statement-breakpoint
CREATE TYPE "public"."shoot_state" AS ENUM('draft', 'matched', 'contract_sent', 'signed', 'funding_requested', 'funded', 'live', 'wrapped', 'delivered', 'approved', 'completed', 'cancelled');--> statement-breakpoint
CREATE TABLE "shoot_roles" (
	"shoot_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"role" "role_id" NOT NULL,
	"have" boolean DEFAULT false NOT NULL,
	"supplier_org_id" uuid,
	CONSTRAINT "shoot_roles_shoot_id_position_pk" PRIMARY KEY("shoot_id","position")
);
--> statement-breakpoint
CREATE TABLE "shoots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"created_by" uuid NOT NULL,
	"brand" text NOT NULL,
	"idea" text NOT NULL,
	"date" date NOT NULL,
	"city" text NOT NULL,
	"budget" bigint NOT NULL,
	"state" "shoot_state" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "supplier_busy_dates" (
	"org_id" uuid NOT NULL,
	"date" date NOT NULL,
	CONSTRAINT "supplier_busy_dates_org_id_date_pk" PRIMARY KEY("org_id","date")
);
--> statement-breakpoint
CREATE TABLE "supplier_profiles" (
	"org_id" uuid PRIMARY KEY NOT NULL,
	"role" "role_id" NOT NULL,
	"city" text NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"live" boolean DEFAULT false NOT NULL,
	"rating" real DEFAULT 0 NOT NULL,
	"jobs" integer DEFAULT 0 NOT NULL,
	"fee" bigint NOT NULL,
	"gst_registered" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "shoot_roles" ADD CONSTRAINT "shoot_roles_shoot_id_shoots_id_fk" FOREIGN KEY ("shoot_id") REFERENCES "public"."shoots"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shoot_roles" ADD CONSTRAINT "shoot_roles_supplier_org_id_orgs_id_fk" FOREIGN KEY ("supplier_org_id") REFERENCES "public"."orgs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shoots" ADD CONSTRAINT "shoots_agency_id_orgs_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."orgs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shoots" ADD CONSTRAINT "shoots_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplier_busy_dates" ADD CONSTRAINT "supplier_busy_dates_org_id_orgs_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."orgs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplier_profiles" ADD CONSTRAINT "supplier_profiles_org_id_orgs_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."orgs"("id") ON DELETE no action ON UPDATE no action;