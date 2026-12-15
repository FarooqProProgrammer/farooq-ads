CREATE TYPE "public"."recommendation_priority" AS ENUM('P1', 'P2', 'P3', 'P4');--> statement-breakpoint
CREATE TYPE "public"."recommendation_status" AS ENUM('NEW', 'VIEWED', 'IN_PROGRESS', 'DONE', 'ARCHIVED');--> statement-breakpoint
CREATE TYPE "public"."recommendation_type" AS ENUM('PAUSE_CAMPAIGN', 'SCALE_CAMPAIGN', 'BUDGET_SHIFT', 'COMPETITOR_PRICE', 'PROMOTE_ORGANIC', 'CREATE_BUNDLE');--> statement-breakpoint
CREATE TYPE "public"."task_status" AS ENUM('TODO', 'IN_PROGRESS', 'DONE', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."task_type" AS ENUM('QA_CHECK', 'BUDGET_VERIFICATION', 'CREATIVE_REVIEW', 'PERFORMANCE_ANALYSIS', 'MANUAL_ACTION', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('ADMIN', 'USER');--> statement-breakpoint
CREATE TABLE "ai_analyses" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"workspace_id" varchar(255) NOT NULL,
	"analysis_type" varchar(100) NOT NULL,
	"provider" varchar(50) NOT NULL,
	"model" varchar(100) NOT NULL,
	"prompt" text NOT NULL,
	"response" text NOT NULL,
	"input_snapshot" json DEFAULT '{}'::json NOT NULL,
	"tokens_used" integer,
	"latency_ms" integer DEFAULT 0 NOT NULL,
	"status" varchar(50) DEFAULT 'SUCCESS' NOT NULL,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "ai_analysis_feedback" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"analysis_id" varchar(36) NOT NULL,
	"user_id" varchar(36) NOT NULL,
	"rating" integer,
	"helpful" boolean,
	"comment" text,
	"feedback_type" varchar(50),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_analysis_outcomes" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"analysis_id" varchar(36) NOT NULL,
	"implemented" boolean DEFAULT false NOT NULL,
	"impact_metric" varchar(100),
	"impact_value" double precision,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_request_logs" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"workspace_id" varchar(255),
	"provider" varchar(50) NOT NULL,
	"model" varchar(100) NOT NULL,
	"tokens_used" integer,
	"latency_ms" integer DEFAULT 0 NOT NULL,
	"status" varchar(50) DEFAULT 'SUCCESS' NOT NULL,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "automation_playbooks" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"trigger_status" varchar(50) NOT NULL,
	"actions" json,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "campaigns" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"platform" varchar(50) NOT NULL,
	"name" varchar(255) NOT NULL,
	"external_id" varchar(255) NOT NULL,
	"date" timestamp with time zone NOT NULL,
	"investment" double precision DEFAULT 0 NOT NULL,
	"revenue" double precision DEFAULT 0 NOT NULL,
	"roas" double precision DEFAULT 0 NOT NULL,
	"impressions" integer DEFAULT 0 NOT NULL,
	"clicks" integer DEFAULT 0 NOT NULL,
	"conversions" integer DEFAULT 0 NOT NULL,
	"spent" double precision DEFAULT 0 NOT NULL,
	"status" varchar(50),
	"objective" varchar(100),
	"budget" double precision,
	"target_audience" json,
	"geo_targeting" json,
	"conversion_tracking" boolean DEFAULT false NOT NULL,
	"ad_sets" json,
	CONSTRAINT "campaigns_external_id_unique" UNIQUE("external_id")
);
--> statement-breakpoint
CREATE TABLE "feature_records" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"feature_slug" varchar(120) NOT NULL,
	"name" varchar(255) DEFAULT 'Untitled' NOT NULL,
	"config" json,
	"results" json,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"external_id" varchar(255) NOT NULL,
	"name" varchar(255) NOT NULL,
	"price" double precision DEFAULT 0 NOT NULL,
	"conversion_rate" double precision DEFAULT 0 NOT NULL,
	CONSTRAINT "products_external_id_unique" UNIQUE("external_id")
);
--> statement-breakpoint
CREATE TABLE "recommendation_activities" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"recommendation_id" varchar(36) NOT NULL,
	"actor_id" varchar(36),
	"from_status" varchar(50),
	"to_status" varchar(50),
	"notes" text,
	"changes" json,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recommendations" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"type" "recommendation_type" NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text NOT NULL,
	"data" json DEFAULT '{}'::json NOT NULL,
	"status" "recommendation_status" DEFAULT 'NEW' NOT NULL,
	"owner_id" varchar(36),
	"due_date" date,
	"priority" "recommendation_priority",
	"outcome_summary" text,
	"linked_task_ids" json,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sales" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"external_id" varchar(255) NOT NULL,
	"product_id" varchar(36),
	"quantity" integer DEFAULT 1 NOT NULL,
	"total_amount" double precision DEFAULT 0 NOT NULL,
	"date" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sales_external_id_unique" UNIQUE("external_id")
);
--> statement-breakpoint
CREATE TABLE "tasks" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"type" "task_type" DEFAULT 'OTHER' NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"status" "task_status" DEFAULT 'TODO' NOT NULL,
	"owner_id" varchar(36),
	"due_date" date,
	"sla_minutes" integer,
	"related_recommendation_id" varchar(36),
	"metadata" json,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"email" varchar(255) NOT NULL,
	"password_hash" varchar(255) NOT NULL,
	"role" "user_role" DEFAULT 'USER' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "ai_analysis_feedback" ADD CONSTRAINT "ai_analysis_feedback_analysis_id_ai_analyses_id_fk" FOREIGN KEY ("analysis_id") REFERENCES "public"."ai_analyses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_analysis_outcomes" ADD CONSTRAINT "ai_analysis_outcomes_analysis_id_ai_analyses_id_fk" FOREIGN KEY ("analysis_id") REFERENCES "public"."ai_analyses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendation_activities" ADD CONSTRAINT "recommendation_activities_recommendation_id_recommendations_id_fk" FOREIGN KEY ("recommendation_id") REFERENCES "public"."recommendations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendation_activities" ADD CONSTRAINT "recommendation_activities_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendations" ADD CONSTRAINT "recommendations_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_related_recommendation_id_recommendations_id_fk" FOREIGN KEY ("related_recommendation_id") REFERENCES "public"."recommendations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_analyses_workspace_idx" ON "ai_analyses" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "ai_analyses_type_idx" ON "ai_analyses" USING btree ("analysis_type");--> statement-breakpoint
CREATE INDEX "ai_analysis_feedback_analysis_idx" ON "ai_analysis_feedback" USING btree ("analysis_id");--> statement-breakpoint
CREATE INDEX "ai_analysis_outcomes_analysis_idx" ON "ai_analysis_outcomes" USING btree ("analysis_id");--> statement-breakpoint
CREATE INDEX "ai_request_logs_workspace_idx" ON "ai_request_logs" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "feature_records_slug_idx" ON "feature_records" USING btree ("feature_slug");--> statement-breakpoint
CREATE INDEX "recommendation_activities_rec_idx" ON "recommendation_activities" USING btree ("recommendation_id");