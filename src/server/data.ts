import { and, desc, eq, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import * as t from "@/db/schema";

export type Kind = "routines" | "exercises" | "meals" | "checkins" | "logs" | "tips";

export const KINDS: Kind[] = ["routines", "exercises", "meals", "checkins", "logs", "tips"];
const WRITABLE: Kind[] = ["routines", "exercises", "meals", "checkins", "logs"];

const n = (v: unknown, fallback = 0): number => {
  const x = typeof v === "number" ? v : Number(v);
  return Number.isFinite(x) ? x : fallback;
};
const s = (v: unknown, fallback = ""): string => (typeof v === "string" ? v.trim() : fallback);
const maybeNum = (v: unknown): number | null =>
  v === null || v === undefined || v === "" ? null : n(v);

export async function list(kind: Kind, userId: number) {
  switch (kind) {
    case "routines":
      return db.select().from(t.routines).where(eq(t.routines.userId, userId)).orderBy(t.routines.id);
    case "exercises":
      return db
        .select()
        .from(t.exercises)
        .where(or(isNull(t.exercises.userId), eq(t.exercises.userId, userId)))
        .orderBy(t.exercises.name);
    case "meals":
      return db.select().from(t.meals).where(eq(t.meals.userId, userId)).orderBy(t.meals.id);
    case "checkins":
      return db
        .select()
        .from(t.checkins)
        .where(eq(t.checkins.userId, userId))
        .orderBy(desc(t.checkins.weekStart));
    case "logs":
      return db
        .select()
        .from(t.logs)
        .where(eq(t.logs.userId, userId))
        .orderBy(desc(t.logs.date), desc(t.logs.id));
    case "tips":
      return db.select().from(t.tips).orderBy(t.tips.id);
    default:
      return [];
  }
}

export async function create(kind: Kind, userId: number, body: Record<string, unknown>) {
  if (!WRITABLE.includes(kind)) throw new Error("Este recurso no admite altas.");
  switch (kind) {
    case "routines": {
      const name = s(body.name);
      if (!name) throw new Error("La rutina necesita nombre.");
      const rows = await db
        .insert(t.routines)
        .values({
          userId,
          name,
          day: s(body.day, "Lunes"),
          level: s(body.level, "principiante"),
          goal: s(body.goal, "tradicional"),
          focus: s(body.focus, "Cuerpo completo"),
          location: s(body.location, "casa") === "gimnasio" ? "gimnasio" : "casa",
          durationMin: n(body.durationMin, 30),
          note: s(body.note),
          exercises: Array.isArray(body.exercises) ? (body.exercises as t.Routine["exercises"]) : [],
        })
        .returning();
      return rows[0];
    }
    case "exercises": {
      const name = s(body.name);
      if (!name) throw new Error("El ejercicio necesita nombre.");
      const rows = await db
        .insert(t.exercises)
        .values({
          userId,
          name,
          muscle: s(body.muscle, "Cuerpo completo"),
          level: s(body.level, "principiante"),
          equipment: s(body.equipment, "peso corporal"),
          location: s(body.location, "ambos") === "casa" || s(body.location, "ambos") === "gimnasio" ? s(body.location, "ambos") : "ambos",
          pictogram: s(body.pictogram, "sentadilla"),
          description: s(body.description),
          kcalMin: n(body.kcalMin, 6),
          custom: true,
        })
        .returning();
      return rows[0];
    }
    case "meals": {
      const name = s(body.name);
      if (!name) throw new Error("La comida necesita nombre.");
      const rows = await db
        .insert(t.meals)
        .values({
          userId,
          name,
          type: s(body.type, "Almuerzo"),
          time: s(body.time),
          calories: n(body.calories),
          protein: n(body.protein),
          carbs: n(body.carbs),
          fat: n(body.fat),
          notes: s(body.notes),
        })
        .returning();
      return rows[0];
    }
    case "checkins": {
      const weekStart = s(body.weekStart);
      if (!weekStart) throw new Error("Falta la semana del check-in.");
      const rows = await db
        .insert(t.checkins)
        .values({
          userId,
          weekStart,
          weightKg: maybeNum(body.weightKg),
          waist: maybeNum(body.waist),
          hip: maybeNum(body.hip),
          arm: maybeNum(body.arm),
          thigh: maybeNum(body.thigh),
          energy: Math.min(5, Math.max(1, n(body.energy, 3))),
          sleep: Math.min(5, Math.max(1, n(body.sleep, 3))),
          notes: s(body.notes),
        })
        .returning();
      const row = rows[0];
      if (row) await recalibrate(userId, row);
      return row;
    }
    case "logs": {
      const rows = await db
        .insert(t.logs)
        .values({
          userId,
          routineId: body.routineId ? n(body.routineId) : null,
          routineName: s(body.routineName, "Sesión"),
          date: s(body.date),
          durationMin: n(body.durationMin),
          kcal: n(body.kcal),
          completed: body.completed !== false,
          exercises: Array.isArray(body.exercises) ? (body.exercises as t.Log["exercises"]) : [],
        })
        .returning();
      return rows[0];
    }
    default:
      throw new Error("Recurso no válido.");
  }
}

/** El check-in actualiza el peso y las medidas de la ficha del usuario. */
async function recalibrate(userId: number, row: t.Checkin) {
  const patch: Partial<typeof t.users.$inferInsert> = {};
  if (row.weightKg) patch.weightKg = row.weightKg;
  const current = await db.select().from(t.users).where(eq(t.users.id, userId)).limit(1);
  if (!current[0]) return;
  const m = { ...current[0].measurements };
  let touched = false;
  const map: Array<[string, number | null]> = [
    ["cintura", row.waist],
    ["cadera", row.hip],
    ["brazo", row.arm],
    ["muslo", row.thigh],
  ];
  for (const [k, v] of map) {
    if (v) {
      m[k] = v;
      touched = true;
    }
  }
  if (touched) patch.measurements = m;
  if (Object.keys(patch).length) {
    await db.update(t.users).set(patch).where(eq(t.users.id, userId));
  }
}

export async function update(kind: Kind, userId: number, id: number, body: Record<string, unknown>) {
  switch (kind) {
    case "routines": {
      const patch: Partial<typeof t.routines.$inferInsert> = {};
      if (body.name !== undefined) patch.name = s(body.name);
      if (body.day !== undefined) patch.day = s(body.day);
      if (body.level !== undefined) patch.level = s(body.level);
      if (body.goal !== undefined) patch.goal = s(body.goal);
      if (body.focus !== undefined) patch.focus = s(body.focus);
      if (body.location !== undefined)
        patch.location = s(body.location) === "gimnasio" ? "gimnasio" : "casa";
      if (body.durationMin !== undefined) patch.durationMin = n(body.durationMin, 30);
      if (body.note !== undefined) patch.note = s(body.note);
      if (body.exercises !== undefined && Array.isArray(body.exercises))
        patch.exercises = body.exercises as t.Routine["exercises"];
      return first(
        await db
          .update(t.routines)
          .set(patch)
          .where(and(eq(t.routines.id, id), eq(t.routines.userId, userId)))
          .returning(),
      );
    }
    case "exercises": {
      const patch: Partial<typeof t.exercises.$inferInsert> = {};
      if (body.name !== undefined) patch.name = s(body.name);
      if (body.muscle !== undefined) patch.muscle = s(body.muscle);
      if (body.level !== undefined) patch.level = s(body.level);
      if (body.equipment !== undefined) patch.equipment = s(body.equipment);
      if (body.location !== undefined)
        patch.location =
          s(body.location) === "casa" || s(body.location) === "gimnasio" ? s(body.location) : "ambos";
      if (body.pictogram !== undefined) patch.pictogram = s(body.pictogram);
      if (body.description !== undefined) patch.description = s(body.description);
      if (body.kcalMin !== undefined) patch.kcalMin = n(body.kcalMin, 6);
      return first(
        await db
          .update(t.exercises)
          .set(patch)
          .where(and(eq(t.exercises.id, id), eq(t.exercises.userId, userId)))
          .returning(),
      );
    }
    case "meals": {
      const patch: Partial<typeof t.meals.$inferInsert> = {};
      if (body.name !== undefined) patch.name = s(body.name);
      if (body.type !== undefined) patch.type = s(body.type);
      if (body.time !== undefined) patch.time = s(body.time);
      if (body.calories !== undefined) patch.calories = n(body.calories);
      if (body.protein !== undefined) patch.protein = n(body.protein);
      if (body.carbs !== undefined) patch.carbs = n(body.carbs);
      if (body.fat !== undefined) patch.fat = n(body.fat);
      if (body.notes !== undefined) patch.notes = s(body.notes);
      return first(
        await db
          .update(t.meals)
          .set(patch)
          .where(and(eq(t.meals.id, id), eq(t.meals.userId, userId)))
          .returning(),
      );
    }
    case "checkins": {
      const patch: Partial<typeof t.checkins.$inferInsert> = {};
      if (body.weightKg !== undefined) patch.weightKg = maybeNum(body.weightKg);
      if (body.waist !== undefined) patch.waist = maybeNum(body.waist);
      if (body.hip !== undefined) patch.hip = maybeNum(body.hip);
      if (body.arm !== undefined) patch.arm = maybeNum(body.arm);
      if (body.thigh !== undefined) patch.thigh = maybeNum(body.thigh);
      if (body.energy !== undefined) patch.energy = Math.min(5, Math.max(1, n(body.energy, 3)));
      if (body.sleep !== undefined) patch.sleep = Math.min(5, Math.max(1, n(body.sleep, 3)));
      if (body.notes !== undefined) patch.notes = s(body.notes);
      if (body.weekStart !== undefined) patch.weekStart = s(body.weekStart);
      const row = first(
        await db
          .update(t.checkins)
          .set(patch)
          .where(and(eq(t.checkins.id, id), eq(t.checkins.userId, userId)))
          .returning(),
      );
      if (row) await recalibrate(userId, row);
      return row;
    }
    case "logs": {
      const patch: Partial<typeof t.logs.$inferInsert> = {};
      if (body.durationMin !== undefined) patch.durationMin = n(body.durationMin);
      if (body.kcal !== undefined) patch.kcal = n(body.kcal);
      if (body.completed !== undefined) patch.completed = body.completed !== false;
      if (body.routineName !== undefined) patch.routineName = s(body.routineName);
      return first(
        await db
          .update(t.logs)
          .set(patch)
          .where(and(eq(t.logs.id, id), eq(t.logs.userId, userId)))
          .returning(),
      );
    }
    default:
      throw new Error("Recurso no editable.");
  }
}

export async function remove(kind: Kind, userId: number, id: number) {
  switch (kind) {
    case "routines": {
      const rows = await db
        .delete(t.routines)
        .where(and(eq(t.routines.id, id), eq(t.routines.userId, userId)))
        .returning();
      return rows.length > 0;
    }
    case "exercises": {
      const rows = await db
        .delete(t.exercises)
        .where(and(eq(t.exercises.id, id), eq(t.exercises.userId, userId)))
        .returning();
      return rows.length > 0;
    }
    case "meals": {
      const rows = await db
        .delete(t.meals)
        .where(and(eq(t.meals.id, id), eq(t.meals.userId, userId)))
        .returning();
      return rows.length > 0;
    }
    case "checkins": {
      const rows = await db
        .delete(t.checkins)
        .where(and(eq(t.checkins.id, id), eq(t.checkins.userId, userId)))
        .returning();
      return rows.length > 0;
    }
    case "logs": {
      const rows = await db
        .delete(t.logs)
        .where(and(eq(t.logs.id, id), eq(t.logs.userId, userId)))
        .returning();
      return rows.length > 0;
    }
    default:
      throw new Error("Recurso no borrable.");
  }
}

function first<T>(rows: T[]): T | undefined {
  return rows[0];
}
