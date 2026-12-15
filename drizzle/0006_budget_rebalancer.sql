CREATE TYPE "public"."budget_recommendation_status" AS ENUM('PENDING', 'APPROVED', 'REJECTED', 'EXPIRED');--> statement-breakpoint
CREATE TYPE "public"."budget_adjustment_status" AS ENUM('PENDING', 'QUEUED', 'DISPATCHED', 'FAILED');--> statement-breakpoint
CREATE TABLE "budget_recommendations" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"platform" varchar(50) NOT NULL,
	"status" "budget_recommendation_status" DEFAULT 'PENDING' NOT NULL,
	"rationale" text NOT NULL,
	"suggested_delta" double precision NOT NULL,
	"confidence" double precision,
	"campaign_id" varchar(36),
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE "budget_adjustments" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"recommendation_id" varchar(36) NOT NULL,
	"status" "budget_adjustment_status" DEFAULT 'PENDING' NOT NULL,
	"auto_approved" boolean DEFAULT false NOT NULL,
	"actual_delta" double precision NOT NULL,
	"approved_by" varchar(36),
	"dispatched_at" timestamp with time zone,
	"failure_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
ALTER TABLE "budget_recommendations" ADD CONSTRAINT "budget_recommendations_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "budget_adjustments" ADD CONSTRAINT "budget_adjustments_recommendation_id_budget_recommendations_id_fk" FOREIGN KEY ("recommendation_id") REFERENCES "public"."budget_recommendations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "budget_adjustments" ADD CONSTRAINT "budget_adjustments_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "budget_recommendations_status_idx" ON "budget_recommendations" USING btree ("status");--> statement-breakpoint
CREATE INDEX "budget_recommendations_platform_idx" ON "budget_recommendations" USING btree ("platform");--> statement-breakpoint
CREATE INDEX "budget_adjustments_created_idx" ON "budget_adjustments" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "budget_adjustments_recommendation_idx" ON "budget_adjustments" USING btree ("recommendation_id");
