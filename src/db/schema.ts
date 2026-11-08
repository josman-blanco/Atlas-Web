import {
  boolean,
  date,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

/** Usuarios registrados: datos corporales + preferencias del entrenamiento. */
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 200 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  /** Rol de acceso: user | admin */
  role: varchar("role", { length: 20 }).notNull().default("user"),
  /** Acceso a las zonas privadas VIP. */
  isVip: boolean("is_vip").notNull().default(false),
  sex: varchar("sex", { length: 20 }).notNull().default("hombre"),
  age: integer("age").notNull().default(30),
  heightCm: real("height_cm").notNull().default(170),
  weightKg: real("weight_kg").notNull().default(75),
  level: varchar("level", { length: 24 }).notNull().default("principiante"),
  goal: varchar("goal", { length: 40 }).notNull().default("tradicional"),
  activity: varchar("activity", { length: 30 }).notNull().default("ligero"),
  diet: varchar("diet", { length: 40 }).notNull().default("omnivora"),
  /** Dónde entrena: casa | gimnasio | ambos */
  location: varchar("location", { length: 20 }).notNull().default("casa"),
  equipment: jsonb("equipment").$type<string[]>().notNull().default([]),
  measurements: jsonb("measurements").$type<Record<string, number>>()
    .notNull()
    .default({}),
  readTips: jsonb("read_tips").$type<number[]>().notNull().default([]),
  notifyEnabled: boolean("notify_enabled").notNull().default(false),
  notifyHour: integer("notify_hour").notNull().default(8),
  soundEnabled: boolean("sound_enabled").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const sessions = pgTable("sessions", {
  token: varchar("token", { length: 64 }).primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Biblioteca de ejercicios: catálogo global (userId null) + ejercicios propios. */
export const exercises = pgTable("exercises", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 120 }).notNull(),
  muscle: varchar("muscle", { length: 40 }).notNull(),
  level: varchar("level", { length: 24 }).notNull().default("principiante"),
  equipment: varchar("equipment", { length: 40 }).notNull().default("peso corporal"),
  /** Dónde se practica: casa | gimnasio | ambos */
  location: varchar("location", { length: 20 }).notNull().default("ambos"),
  pictogram: varchar("pictogram", { length: 40 }).notNull().default("sentadilla"),
  description: text("description").notNull().default(""),
  kcalMin: real("kcal_min").notNull().default(6),
  custom: boolean("custom").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Rutinas del usuario: bloques semanales con ejercicios por serie/reps. */
export const routines = pgTable("routines", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 140 }).notNull(),
  day: varchar("day", { length: 20 }).notNull(),
  level: varchar("level", { length: 24 }).notNull(),
  goal: varchar("goal", { length: 40 }).notNull(),
  focus: varchar("focus", { length: 80 }).notNull().default("Cuerpo completo"),
  /** Casa | Gimnasio */
  location: varchar("location", { length: 20 }).notNull().default("casa"),
  durationMin: integer("duration_min").notNull().default(30),
  note: text("note").notNull().default(""),
  exercises: jsonb("exercises")
    .$type<{ id?: number; name: string; sets: number; reps: string; rest: number; pictogram?: string }[]>()
    .notNull()
    .default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Comidas del plan alimentario diario. */
export const meals = pgTable("meals", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 140 }).notNull(),
  type: varchar("type", { length: 24 }).notNull(),
  time: varchar("time", { length: 10 }).notNull().default(""),
  calories: integer("calories").notNull().default(0),
  protein: real("protein").notNull().default(0),
  carbs: real("carbs").notNull().default(0),
  fat: real("fat").notNull().default(0),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Check-in semanal: el motor que recalibra rutina y dieta. */
export const checkins = pgTable("checkins", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  weekStart: date("week_start").notNull(),
  weightKg: real("weight_kg"),
  waist: real("waist"),
  hip: real("hip"),
  arm: real("arm"),
  thigh: real("thigh"),
  energy: integer("energy").notNull().default(3),
  sleep: integer("sleep").notNull().default(3),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Registro de sesiones completadas. */
export const logs = pgTable("logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  routineId: integer("routine_id"),
  routineName: varchar("routine_name", { length: 140 }).notNull(),
  date: date("date").notNull(),
  durationMin: integer("duration_min").notNull().default(0),
  kcal: integer("kcal").notNull().default(0),
  completed: boolean("completed").notNull().default(true),
  exercises: jsonb("exercises")
    .$type<{ name: string; sets: number; reps: string }[]>()
    .notNull()
    .default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Fichas de consejo del entrenador. */
export const tips = pgTable("tips", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 160 }).notNull(),
  body: text("body").notNull(),
  category: varchar("category", { length: 40 }).notNull(),
  level: varchar("level", { length: 24 }),
  goal: varchar("goal", { length: 40 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Publicaciones del panel de administración: texto, imagen, gif, vídeo de
 * YouTube, audio o cronómetro, con enlace de fuente y visibilidad pública o VIP.
 */
export const posts = pgTable("posts", {
  id: serial("id").primaryKey(),
  authorId: integer("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 200 }).notNull(),
  body: text("body").notNull().default(""),
  /** texto | imagen | gif | video | audio | cronometro */
  kind: varchar("kind", { length: 20 }).notNull().default("texto"),
  mediaUrl: text("media_url").notNull().default(""),
  youtubeUrl: text("youtube_url").notNull().default(""),
  audioUrl: text("audio_url").notNull().default(""),
  sourceUrl: text("source_url").notNull().default(""),
  sourceName: varchar("source_name", { length: 160 }).notNull().default(""),
  /** publica | vip */
  visibility: varchar("visibility", { length: 12 }).notNull().default("publica"),
  timerSeconds: integer("timer_seconds").notNull().default(60),
  pinned: boolean("pinned").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type Routine = typeof routines.$inferSelect;
export type Exercise = typeof exercises.$inferSelect;
export type Meal = typeof meals.$inferSelect;
export type Checkin = typeof checkins.$inferSelect;
export type Log = typeof logs.$inferSelect;
export type Tip = typeof tips.$inferSelect;
export type Post = typeof posts.$inferSelect;
