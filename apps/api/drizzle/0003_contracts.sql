CREATE TYPE "public"."kyc_status" AS ENUM('verified', 'failed');--> statement-breakpoint
CREATE TYPE "public"."line_status" AS ENUM('pending', 'signed', 'declined');--> statement-breakpoint
CREATE TYPE "public"."pay_stage" AS ENUM('wrap', 'approval');--> statement-breakpoint
CREATE TABLE "contract_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shoot_id" uuid NOT NULL,
	"role" "role_id" NOT NULL,
	"supplier_org_id" uuid NOT NULL,
	"fee" bigint NOT NULL,
	"gst" bigint NOT NULL,
	"stage" "pay_stage" NOT NULL,
	"status" "line_status" DEFAULT 'pending' NOT NULL,
	"signed_at" timestamp with time zone,
	"signed_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "supplier_kyc" (
	"org_id" uuid PRIMARY KEY NOT NULL,
	"status" "kyc_status" NOT NULL,
	"pan_masked" text NOT NULL,
	"bank_last4" text NOT NULL,
	"ifsc" text NOT NULL,
	"reason" text,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "contract_lines" ADD CONSTRAINT "contract_lines_shoot_id_shoots_id_fk" FOREIGN KEY ("shoot_id") REFERENCES "public"."shoots"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contract_lines" ADD CONSTRAINT "contract_lines_supplier_org_id_orgs_id_fk" FOREIGN KEY ("supplier_org_id") REFERENCES "public"."orgs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contract_lines" ADD CONSTRAINT "contract_lines_signed_by_users_id_fk" FOREIGN KEY ("signed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplier_kyc" ADD CONSTRAINT "supplier_kyc_org_id_orgs_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."orgs"("id") ON DELETE no action ON UPDATE no action;