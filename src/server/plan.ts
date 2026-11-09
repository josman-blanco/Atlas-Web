import { and, desc, eq, isNull, or } from "drizzle-orm";
import { db, type DbExecutor } from "@/db";
import * as t from "@/db/schema";
import {
  DAYS,
  SPANISH_DAYS,
  splitFor,
  targets,
  todayIndex,
  volume,
  type Targets,
} from "@/lib/fitness";

const LEVEL_RANK: Record<string, number> = { principiante: 0, intermedio: 1, avanzado: 2 };

const FOCUS_MUSCLES: Record<string, string[]> = {
  Empuje: ["pecho", "hombro", "tríceps"],
  "Tirón": ["espalda", "bíceps"],
  Pierna: ["pierna", "glúteo"],
  Core: ["core"],
  "Cuerpo completo": ["pecho", "espalda", "pierna", "core"],
  "Full body + cardio": ["pierna", "core", "cardio"],
  "Full body + core": ["pierna", "core", "espalda"],
  "Tren superior": ["pecho", "espalda", "bíceps"],
  Cardio: ["cardio", "core"],
  "Circuito": ["pierna", "pecho", "core", "cardio"],
  "Cardio y movilidad": ["cardio", "movilidad"],
  "Movilidad guiada": ["movilidad"],
  "Pierna suave": ["pierna", "movilidad"],
  "Respiración": ["movilidad"],
};

export async function catalog(userId: number, executor: DbExecutor = db): Promise<t.Exercise[]> {
  return executor
    .select()
    .from(t.exercises)
    .where(or(isNull(t.exercises.userId), eq(t.exercises.userId, userId)))
    .orderBy(t.exercises.name);
}

function allowedEquipment(eqName: string, owned: string[]): boolean {
  if (eqName === "peso corporal" || eqName === "ninguno") return true;
  return owned.includes(eqName);
}

export type Place = "casa" | "gimnasio" | "ambos";

/** Filtra por modalidad: en el gimnasio hay de todo, en casa solo lo doméstico. */
function inPlace(e: t.Exercise, place: Place): boolean {
  if (place === "gimnasio") return e.location !== "casa";
  return e.location !== "gimnasio";
}

export function pickExercises(
  list: t.Exercise[],
  focus: string,
  level: string,
  equipment: string[],
  count: number,
  place: Place = "casa",
): t.Exercise[] {
  const muscles = FOCUS_MUSCLES[focus] ?? ["pecho", "espalda", "pierna", "core"];
  const rank = LEVEL_RANK[level] ?? 0;
  const usable = list.filter(
    (e) =>
      inPlace(e, place) &&
      muscles.includes(e.muscle) &&
      (place === "gimnasio" || allowedEquipment(e.equipment, equipment)),
  );
  const easy = usable.filter((e) => (LEVEL_RANK[e.level] ?? 0) <= rank);
  const pool = easy.length >= count ? easy : usable;
  // Reparto equilibrado sin repetir grupos musculares en exceso.
  const out: t.Exercise[] = [];
  const seen = new Set<string>();
  for (const e of pool) {
    if (out.length >= count) break;
    if (seen.has(e.muscle) && pool.length > count) continue;
    seen.add(e.muscle);
    out.push(e);
  }
  for (const e of pool) {
    if (out.length >= count) break;
    if (!out.includes(e)) out.push(e);
  }
  return out;
}

const SPLIT_DAY_INDEX = [0, 2, 4, 1, 5, 3, 6];
const GYM_DAYS = ["Lunes", "Miércoles", "Viernes", "Martes", "Jueves"];
const HOME_DAYS = ["Martes", "Sábado", "Domingo", "Jueves", "Lunes"];

type Slot = { day: string; focus: string; location: "casa" | "gimnasio" };

/** Reparto semanal según dónde se entrena. */
function scheduleFor(location: Place, level: string, goal: string): Slot[] {
  const vol = volume(level);
  const split = splitFor(goal, level);
  if (location === "ambos") {
    const gymN = Math.max(1, Math.round(vol.sessions * 0.6));
    const homeN = Math.max(1, vol.sessions - gymN);
    const slots: Slot[] = [];
    for (let i = 0; i < gymN; i++) {
      slots.push({ day: GYM_DAYS[i % GYM_DAYS.length], focus: split[i % split.length], location: "gimnasio" });
    }
    for (let i = 0; i < homeN; i++) {
      slots.push({
        day: HOME_DAYS[i % HOME_DAYS.length],
        focus: split[(gymN + i) % split.length],
        location: "casa",
      });
    }
    return slots;
  }
  return split.map((focus, i) => ({
    day: DAYS[SPLIT_DAY_INDEX[i] % DAYS.length],
    focus,
    location,
  }));
}

const PLACE_NOTE: Record<string, string> = {
  gimnasio:
    "Ajusta el asiento antes de cargar, deja 1-2 repeticiones en reserva en la primera serie y anota los pesos para progresar cada semana.",
  casa:
    "Controla la técnica a cámara lenta: mejor dos series limpias que cuatro apresuradas.",
};

/** Genera el plan inicial (y el de cada nueva cuenta) a partir de la ficha. */
export async function generateStarterPlan(user: t.User, executor: DbExecutor = db): Promise<number> {
  const vol = volume(user.level);
  const place: Place = (user.location as Place) || "casa";
  const slots = scheduleFor(place, user.level, user.goal);
  const list = await catalog(user.id, executor);
  let created = 0;
  for (const slot of slots) {
    const picked = pickExercises(list, slot.focus, user.level, user.equipment, 5, slot.location);
    if (!picked.length) continue;
    await executor.insert(t.routines).values({
      userId: user.id,
      name: `${slot.focus} · ${slot.day}`,
      day: slot.day,
      level: user.level,
      goal: user.goal,
      focus: slot.focus,
      location: slot.location,
      durationMin: vol.duration,
      note: PLACE_NOTE[slot.location] ?? "",
      exercises: picked.map((e) => ({
        id: e.id,
        name: e.name,
        sets: vol.sets,
        reps: e.muscle === "cardio" || e.muscle === "movilidad" ? "45 s" : repScheme(user.goal, e),
        rest: vol.rest,
        pictogram: e.pictogram,
      })),
    });
    created++;
  }
  return created;
}

function repScheme(goal: string, e: t.Exercise): string {
  if (e.muscle === "core" || e.muscle === "movilidad") return "3 × 30 s";
  if (goal === "perder grasa" || goal === "resistencia") return "3 × 15";
  if (goal === "ganar músculo") return "3 × 8";
  return "3 × 12";
}

/** Plan alimentario inicial repartido por porcentajes sobre el gasto. */
export async function generateStarterMeals(user: t.User, executor: DbExecutor = db): Promise<number> {
  const tg = targets(user.sex, user.weightKg, user.heightCm, user.age, user.activity, user.goal);
  const vegan = user.diet === "vegetariana" || user.diet === "vegana";
  const p = Math.round;
  const plan: Array<[string, string, string, number]> = [
    ["Desayuno", "08:00", vegan ? "Avena con plátano, leche de soja y canela" : "Avena con plátano, yogur y nueces", 0.25],
    ["Almuerzo", "14:00", vegan ? "Quinoa con garbanzos, verduras asadas y tahini" : "Pechuga de pollo, quinoa y pimientos asados", 0.35],
    ["Tentempié", "17:30", "Yogur griego con frutos rojos y almendras", 0.1],
    ["Cena", "21:00", vegan ? "Tofu salteado con arroz y brócoli" : "Merluza al horno con patata y brócoli", 0.3],
  ];
  for (const [type, time, name, pct] of plan) {
    const kcal = p((tg.kcal * pct) / 5) * 5;
    await executor.insert(t.meals).values({
      userId: user.id,
      name,
      type,
      time,
      calories: kcal,
      protein: p((tg.protein * pct * 1.05)),
      carbs: p((tg.carbs * pct)),
      fat: p((tg.fat * pct)),
      notes: "",
    });
  }
  return plan.length;
}

function kcalForRoutine(durationMin: number, level: string, weightKg: number): number {
  const perMin = level === "avanzado" ? 9.5 : level === "intermedio" ? 8 : 6.5;
  return Math.round(durationMin * perMin * (weightKg / 70));
}

export type PlanDay = {
  index: number;
  day: string;
  short: string;
  routineId: number | null;
  name: string;
  focus: string;
  duration: number;
  kcal: number;
  rest: boolean;
  done: boolean;
  location: string | null;
};

/** Sesión propuesta para hoy, una por modalidad (casa / gimnasio). */
export type TodayOption = {
  id: number;
  name: string;
  focus: string;
  durationMin: number;
  kcal: number;
  optional: boolean;
  location: string;
  note: string;
  exercises: { id?: number; name: string; sets: number; reps: string; rest: number; pictogram?: string }[];
};

export type Plan = {
  targets: Targets;
  week: PlanDay[];
  today: PlanDay | null;
  todayRoutine: (t.Routine & { kcal: number; optional: boolean }) | null;
  todayOptions: TodayOption[];
  stats: {
    streak: number;
    weekMinutes: number;
    weekKcal: number;
    sessionsWeek: number;
    sessionsGoal: number;
    weightSeries: { date: string; weight: number }[];
    lastCheckin: t.Checkin | null;
    pendingCheckin: boolean;
  };
};

export async function getPlan(user: t.User): Promise<Plan> {
  const tg = targets(
    user.sex,
    user.weightKg,
    user.heightCm,
    user.age,
    user.activity,
    user.goal,
  );
  const [routines, logs, checkins] = await Promise.all([
    db.select().from(t.routines).where(eq(t.routines.userId, user.id)).orderBy(t.routines.id),
    db.select().from(t.logs).where(eq(t.logs.userId, user.id)).orderBy(desc(t.logs.date)),
    db.select().from(t.checkins).where(eq(t.checkins.userId, user.id)).orderBy(desc(t.checkins.weekStart)),
  ]);

  const vol = volume(user.level);
  const today = todayIndex();
  const doneDates = new Set(logs.filter((l) => l.completed).map((l) => l.date));
  const todayISO = new Date().toISOString().slice(0, 10);

  const week: PlanDay[] = SPANISH_DAYS.map((short, i) => {
    const scheduled = routines.filter((x) => x.day === DAYS[i]);
    const isRest = scheduled.length === 0;
    const r = scheduled[0] ?? null;
    const date = dateForIndex(i);
    return {
      index: i,
      day: DAYS[i],
      short,
      routineId: isRest ? null : (r?.id ?? null),
      name: isRest ? "Descanso activo" : (r?.name ?? "Sesión libre"),
      focus: isRest ? "Movilidad y caminata" : (r?.focus ?? "Cuerpo completo"),
      duration: isRest ? 15 : (r?.durationMin ?? vol.duration),
      kcal: isRest ? 60 : kcalForRoutine(r?.durationMin ?? vol.duration, user.level, user.weightKg),
      rest: isRest,
      done: doneDates.has(date),
      location: isRest ? null : r?.location ?? "casa",
    };
  });

  // Una propuesta de sesión por modalidad: la programada hoy o, si descansas,
  // la primera de esa modalidad marcada como opcional.
  const scheduledToday = routines.filter((r) => r.day === DAYS[today]);
  const places = Array.from(new Set(routines.map((r) => r.location)));
  const placeRank = (p: string) =>
    p === user.location ? 0 : user.location === "ambos" && p === "casa" ? 1 : 2;

  const todayOptions: TodayOption[] = places
    .map((place) => {
      const sched = scheduledToday.find((r) => r.location === place);
      const chosen = sched ?? routines.find((r) => r.location === place);
      if (!chosen) return null;
      return {
        id: chosen.id,
        name: chosen.name,
        focus: chosen.focus,
        durationMin: chosen.durationMin,
        kcal: kcalForRoutine(chosen.durationMin, user.level, user.weightKg),
        optional: !sched,
        location: place,
        note: chosen.note,
        exercises: chosen.exercises ?? [],
      } satisfies TodayOption;
    })
    .filter((x): x is TodayOption => x !== null)
    .sort((a, b) => placeRank(a.location) - placeRank(b.location));

  const isRestDay = scheduledToday.length === 0;
  const chosenRoutine =
    scheduledToday.find((r) => r.location === user.location) ??
    scheduledToday[0] ??
    routines.find((r) => r.location === user.location) ??
    routines[0] ??
    null;
  const todayRoutine = chosenRoutine
    ? {
        ...chosenRoutine,
        kcal: kcalForRoutine(chosenRoutine.durationMin, user.level, user.weightKg),
        optional: isRestDay,
      }
    : null;

  // Racha: días consecutivos con sesión, contando desde hoy o desde ayer.
  let streak = 0;
  const cursor = new Date();
  if (!doneDates.has(cursor.toISOString().slice(0, 10))) cursor.setDate(cursor.getDate() - 1);
  while (doneDates.has(cursor.toISOString().slice(0, 10))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  const weekStartISO = weekStartOf(new Date());
  const inWeek = logs.filter((l) => l.date >= weekStartISO);
  const weightSeries = [...checkins]
    .reverse()
    .filter((c) => c.weightKg)
    .map((c) => ({ date: c.weekStart, weight: c.weightKg as number }));

  const thisWeekCheckin = checkins.find((c) => c.weekStart === weekStartISO);

  return {
    targets: tg,
    week,
    today: week[today] ?? null,
    todayRoutine,
    todayOptions,
    stats: {
      streak,
      weekMinutes: inWeek.reduce((a, l) => a + l.durationMin, 0),
      weekKcal: inWeek.reduce((a, l) => a + l.kcal, 0),
      sessionsWeek: inWeek.filter((l) => l.completed).length,
      sessionsGoal: vol.sessions,
      weightSeries,
      lastCheckin: checkins[0] ?? null,
      pendingCheckin: !thisWeekCheckin,
    },
  };
}

function dateForIndex(index: number): string {
  const now = new Date();
  const day = now.getDay();
  const todayIdx = day === 0 ? 6 : day - 1;
  const d = new Date(now);
  d.setDate(now.getDate() - todayIdx + index);
  return d.toISOString().slice(0, 10);
}

function weekStartOf(d: Date): string {
  const copy = new Date(d);
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  copy.setHours(0, 0, 0, 0);
  return copy.toISOString().slice(0, 10);
}

export async function saveSession(
  userId: number,
  routine: { id?: number; name: string; duration: number; kcal: number; exercises: { name: string; sets: number; reps: string }[] },
): Promise<t.Log> {
  const rows = await db
    .insert(t.logs)
    .values({
      userId,
      routineId: routine.id ?? null,
      routineName: routine.name,
      date: new Date().toISOString().slice(0, 10),
      durationMin: routine.duration,
      kcal: routine.kcal,
      completed: true,
      exercises: routine.exercises,
    })
    .returning();
  return rows[0];
}

export async function hasSessionToday(userId: number): Promise<boolean> {
  const today = new Date().toISOString().slice(0, 10);
  const rows = await db
    .select({ id: t.logs.id })
    .from(t.logs)
    .where(and(eq(t.logs.userId, userId), eq(t.logs.date, today)))
    .limit(1);
  return rows.length > 0;
}
