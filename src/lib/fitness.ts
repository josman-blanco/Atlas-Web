/** Cálculos del entrenador: gasto, macros, volumen y reparto semanal. */

export const LEVELS = ["principiante", "intermedio", "avanzado"] as const;
export const GOALS = [
  "perder grasa",
  "ganar músculo",
  "resistencia",
  "tonificar",
  "movilidad y salud",
  "tradicional",
] as const;
export const ACTIVITIES = ["sedentario", "ligero", "moderado", "alto", "muy alto"] as const;
export const EQUIPMENT = [
  "peso corporal",
  "mancuernas",
  "banda elástica",
  "barra",
  "silla",
  "máquina",
  "polea",
] as const;

/** Dónde entrena la persona. */
export const LOCATIONS = ["casa", "gimnasio", "ambos"] as const;

export function locationLabel(v: string): string {
  if (v === "gimnasio") return "Gimnasio";
  if (v === "ambos") return "Casa y gimnasio";
  return "En casa";
}
export const DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"] as const;
export const MEAL_TYPES = ["Desayuno", "Almuerzo", "Cena", "Tentempié"] as const;

const ACTIVITY_FACTOR: Record<string, number> = {
  sedentario: 1.2,
  ligero: 1.375,
  moderado: 1.55,
  alto: 1.725,
  "muy alto": 1.9,
};

/** Mifflin-St Jeor. */
export function bmr(sex: string, weightKg: number, heightCm: number, age: number): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === "mujer" ? base - 161 : base + 5;
}

export function tdee(
  sex: string,
  weightKg: number,
  heightCm: number,
  age: number,
  activity: string,
): number {
  return Math.round(bmr(sex, weightKg, heightCm, age) * (ACTIVITY_FACTOR[activity] ?? 1.375));
}

export type Targets = {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  waterL: number;
};

const GOAL_RULES: Record<string, { kcal: number; protein: number; fat: number; label: string }> = {
  "perder grasa": { kcal: 0.8, protein: 2.0, fat: 0.8, label: "Déficit moderado" },
  "ganar músculo": { kcal: 1.1, protein: 1.9, fat: 0.9, label: "Superávit controlado" },
  resistencia: { kcal: 1.05, protein: 1.7, fat: 0.9, label: "Mantenimiento activo" },
  tonificar: { kcal: 0.95, protein: 1.8, fat: 0.85, label: "Ligero déficit" },
  "movilidad y salud": { kcal: 1.0, protein: 1.6, fat: 0.9, label: "Mantenimiento" },
  tradicional: { kcal: 1.0, protein: 1.8, fat: 0.9, label: "Mantenimiento" },
};

export function targets(
  sex: string,
  weightKg: number,
  heightCm: number,
  age: number,
  activity: string,
  goal: string,
): Targets {
  const rule = GOAL_RULES[goal] ?? GOAL_RULES.tradicional;
  const kcal = Math.round((tdee(sex, weightKg, heightCm, age, activity) * rule.kcal) / 10) * 10;
  const protein = Math.round(weightKg * rule.protein);
  const fat = Math.round(weightKg * rule.fat);
  const carbs = Math.max(40, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const waterL = Math.round((weightKg * 0.035 + 0.3) * 10) / 10;
  return { kcal, protein, carbs, fat, waterL };
}

export function goalLabel(goal: string): string {
  return (GOAL_RULES[goal] ?? GOAL_RULES.tradicional).label;
}

/** Sesiones semanales y duración según nivel. */
export function volume(level: string): { sessions: number; duration: number; sets: number; rest: number } {
  if (level === "avanzado") return { sessions: 5, duration: 45, sets: 4, rest: 75 };
  if (level === "intermedio") return { sessions: 4, duration: 35, sets: 3, rest: 60 };
  return { sessions: 3, duration: 25, sets: 3, rest: 60 };
}

/** Reparto semanal según objetivo (p.ej. fuerza vs. quema). */
export function splitFor(goal: string, level: string): string[] {
  const s = volume(level).sessions;
  const splits: Record<string, string[]> = {
    "perder grasa": ["Full body + cardio", "Tren superior", "Full body + core", "Pierna", "Cardio y movilidad"],
    "ganar músculo": ["Empuje", "Tirón", "Pierna", "Empuje", "Cuerpo completo"],
    resistencia: ["Cuerpo completo", "Pierna", "Tren superior", "Circuito", "Movilidad"],
    tonificar: ["Tren superior", "Pierna", "Cuerpo completo", "Core", "Movilidad"],
    "movilidad y salud": ["Movilidad guiada", "Tren superior", "Pierna suave", "Core", "Respiración"],
    tradicional: ["Tren superior", "Pierna", "Tren superior", "Pierna", "Cuerpo completo"],
  };
  return (splits[goal] ?? splits.tradicional).slice(0, s);
}

/** IMC orientativo para la ficha. */
export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}

export function bmiLabel(v: number): string {
  if (v < 18.5) return "Bajo peso";
  if (v < 25) return "Peso normal";
  if (v < 30) return "Sobrepeso";
  return "Obesidad";
}

/** Lunes de la semana de una fecha (YYYY-MM-DD). */
export function weekStart(d: Date = new Date()): string {
  const copy = new Date(d);
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  copy.setHours(0, 0, 0, 0);
  return copy.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export const SPANISH_DAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

export function todayIndex(d: Date = new Date()): number {
  const day = d.getDay();
  return day === 0 ? 6 : day - 1;
}

export function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" });
}

export function greeting(d: Date = new Date()): string {
  const h = d.getHours();
  if (h < 6) return "Buenas noches";
  if (h < 13) return "Buenos días";
  if (h < 21) return "Buenas tardes";
  return "Buenas noches";
}
