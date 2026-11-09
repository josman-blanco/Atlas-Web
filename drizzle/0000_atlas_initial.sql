CREATE TABLE "checkins" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"week_start" date NOT NULL,
	"weight_kg" real,
	"waist" real,
	"hip" real,
	"arm" real,
	"thigh" real,
	"energy" integer DEFAULT 3 NOT NULL,
	"sleep" integer DEFAULT 3 NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exercises" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer,
	"name" varchar(120) NOT NULL,
	"muscle" varchar(40) NOT NULL,
	"level" varchar(24) DEFAULT 'principiante' NOT NULL,
	"equipment" varchar(40) DEFAULT 'peso corporal' NOT NULL,
	"location" varchar(20) DEFAULT 'ambos' NOT NULL,
	"pictogram" varchar(40) DEFAULT 'sentadilla' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"kcal_min" real DEFAULT 6 NOT NULL,
	"custom" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"routine_id" integer,
	"routine_name" varchar(140) NOT NULL,
	"date" date NOT NULL,
	"duration_min" integer DEFAULT 0 NOT NULL,
	"kcal" integer DEFAULT 0 NOT NULL,
	"completed" boolean DEFAULT true NOT NULL,
	"exercises" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "meals" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"name" varchar(140) NOT NULL,
	"type" varchar(24) NOT NULL,
	"time" varchar(10) DEFAULT '' NOT NULL,
	"calories" integer DEFAULT 0 NOT NULL,
	"protein" real DEFAULT 0 NOT NULL,
	"carbs" real DEFAULT 0 NOT NULL,
	"fat" real DEFAULT 0 NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "posts" (
	"id" serial PRIMARY KEY NOT NULL,
	"author_id" integer NOT NULL,
	"title" varchar(200) NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"kind" varchar(20) DEFAULT 'texto' NOT NULL,
	"media_url" text DEFAULT '' NOT NULL,
	"youtube_url" text DEFAULT '' NOT NULL,
	"audio_url" text DEFAULT '' NOT NULL,
	"source_url" text DEFAULT '' NOT NULL,
	"source_name" varchar(160) DEFAULT '' NOT NULL,
	"visibility" varchar(12) DEFAULT 'publica' NOT NULL,
	"timer_seconds" integer DEFAULT 60 NOT NULL,
	"pinned" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "routines" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"name" varchar(140) NOT NULL,
	"day" varchar(20) NOT NULL,
	"level" varchar(24) NOT NULL,
	"goal" varchar(40) NOT NULL,
	"focus" varchar(80) DEFAULT 'Cuerpo completo' NOT NULL,
	"location" varchar(20) DEFAULT 'casa' NOT NULL,
	"duration_min" integer DEFAULT 30 NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"exercises" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"token" varchar(64) PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tips" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" varchar(160) NOT NULL,
	"body" text NOT NULL,
	"category" varchar(40) NOT NULL,
	"level" varchar(24),
	"goal" varchar(40),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(120) NOT NULL,
	"email" varchar(200) NOT NULL,
	"password_hash" text NOT NULL,
	"role" varchar(20) DEFAULT 'user' NOT NULL,
	"is_vip" boolean DEFAULT false NOT NULL,
	"sex" varchar(20) DEFAULT 'hombre' NOT NULL,
	"age" integer DEFAULT 30 NOT NULL,
	"height_cm" real DEFAULT 170 NOT NULL,
	"weight_kg" real DEFAULT 75 NOT NULL,
	"level" varchar(24) DEFAULT 'principiante' NOT NULL,
	"goal" varchar(40) DEFAULT 'tradicional' NOT NULL,
	"activity" varchar(30) DEFAULT 'ligero' NOT NULL,
	"diet" varchar(40) DEFAULT 'omnivora' NOT NULL,
	"location" varchar(20) DEFAULT 'casa' NOT NULL,
	"equipment" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"measurements" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"read_tips" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"notify_enabled" boolean DEFAULT false NOT NULL,
	"notify_hour" integer DEFAULT 8 NOT NULL,
	"sound_enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "checkins" ADD CONSTRAINT "checkins_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "logs" ADD CONSTRAINT "logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meals" ADD CONSTRAINT "meals_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "routines" ADD CONSTRAINT "routines_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;