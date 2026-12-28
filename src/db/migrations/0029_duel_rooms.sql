CREATE TABLE "duel_limits" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"count" integer NOT NULL,
	"started_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "duel_rooms" (
	"code" varchar(8) PRIMARY KEY NOT NULL,
	"slug" varchar(40) NOT NULL,
	"options" jsonb NOT NULL,
	"seen" jsonb,
	"status" varchar(10) DEFAULT 'waiting' NOT NULL,
	"version" integer DEFAULT 0 NOT NULL,
	"state" jsonb,
	"engine_version" integer NOT NULL,
	"starter" integer DEFAULT 0 NOT NULL,
	"name_0" varchar(20) NOT NULL,
	"name_1" varchar(20),
	"token_hash_0" varchar(64) NOT NULL,
	"token_hash_1" varchar(64),
	"claim_hash" varchar(64),
	"seen_0" timestamp,
	"seen_1" timestamp,
	"moved_0" integer DEFAULT 0 NOT NULL,
	"moved_1" integer DEFAULT 0 NOT NULL,
	"wins_0" integer DEFAULT 0 NOT NULL,
	"wins_1" integer DEFAULT 0 NOT NULL,
	"draws" integer DEFAULT 0 NOT NULL,
	"rematch_0" boolean DEFAULT false NOT NULL,
	"rematch_1" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "duel_limits_started_at_idx" ON "duel_limits" USING btree ("started_at");--> statement-breakpoint
CREATE INDEX "duel_rooms_updated_at_idx" ON "duel_rooms" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "duel_rooms_created_at_idx" ON "duel_rooms" USING btree ("created_at");