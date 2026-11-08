import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  createSession,
  destroySession,
  getSessionUser,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { generateStarterMeals, generateStarterPlan } from "@/server/plan";

type Ctx = { params: Promise<{ action: string }> };

function publicUser(u: typeof users.$inferSelect) {
  const { passwordHash: _ignored, ...rest } = u;
  void _ignored;
  return rest;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest, ctx: Ctx) {
  const { action } = await ctx.params;
  try {
    if (action === "register") {
      const b = await req.json();
      const name = String(b.name ?? "").trim();
      const email = String(b.email ?? "").trim().toLowerCase();
      const password = String(b.password ?? "");
      if (name.length < 2) return NextResponse.json({ error: "Escribe tu nombre completo." }, { status: 400 });
      if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "El correo no es válido." }, { status: 400 });
      if (password.length < 6)
        return NextResponse.json({ error: "La contraseña debe tener al menos 6 caracteres." }, { status: 400 });

      const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
      if (existing.length)
        return NextResponse.json({ error: "Ya existe una cuenta con ese correo." }, { status: 409 });

      const inserted = await db
        .insert(users)
        .values({
          name,
          email,
          passwordHash: hashPassword(password),
          sex: String(b.sex ?? "hombre"),
          age: Number(b.age) || 30,
          heightCm: Number(b.heightCm) || 170,
          weightKg: Number(b.weightKg) || 75,
          level: String(b.level ?? "principiante"),
          goal: String(b.goal ?? "tradicional"),
          activity: String(b.activity ?? "ligero"),
          diet: String(b.diet ?? "omnivora"),
          location: ["casa", "gimnasio", "ambos"].includes(String(b.location))
            ? String(b.location)
            : "casa",
          equipment: Array.isArray(b.equipment) ? b.equipment.map(String) : [],
          measurements: b.measurements && typeof b.measurements === "object" ? b.measurements : {},
        })
        .returning();

      const user = inserted[0];
      await generateStarterPlan(user);
      await generateStarterMeals(user);
      await createSession(user.id);
      return NextResponse.json({ user: publicUser(user) });
    }

    if (action === "login") {
      const b = await req.json();
      const email = String(b.email ?? "").trim().toLowerCase();
      const password = String(b.password ?? "");
      const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
      const user = rows[0];
      if (!user || !verifyPassword(password, user.passwordHash))
        return NextResponse.json({ error: "Correo o contraseña incorrectos." }, { status: 401 });
      await createSession(user.id);
      return NextResponse.json({ user: publicUser(user) });
    }

    if (action === "logout") {
      await destroySession();
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Acción no válida." }, { status: 404 });
  } catch (err) {
    // Drizzle oculta la causa real (SSL, tabla ausente, credenciales): la sacamos.
    const base = err instanceof Error ? err.message : "Error inesperado.";
    const cause = err instanceof Error && err.cause instanceof Error ? ` → ${err.cause.message}` : "";
    const hint = base.includes("Failed query")
      ? " Revisa DATABASE_URL y ejecuta `npx drizzle-kit push` contra la base de datos de producción."
      : "";
    return NextResponse.json({ error: `${base}${cause}${hint}` }, { status: 400 });
  }
}

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { action } = await ctx.params;
  if (action !== "me") return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ user: null });
  return NextResponse.json({ user: publicUser(user) });
}

/** Actualización parcial de la ficha del usuario. */
export async function PATCH(req: NextRequest, ctx: Ctx) {
  const { action } = await ctx.params;
  if (action !== "me") return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sesión caducada." }, { status: 401 });
  try {
    const b = await req.json();
    const patch: Partial<typeof users.$inferInsert> = {};
    const str = (k: string) => (typeof b[k] === "string" ? (b[k] as string).trim() : undefined);
    const num = (k: string) => (b[k] !== undefined && Number.isFinite(Number(b[k])) ? Number(b[k]) : undefined);

    const name = str("name");
    if (name !== undefined && name.length >= 2) patch.name = name;
    const sex = str("sex");
    if (sex) patch.sex = sex;
    const age = num("age");
    if (age && age >= 13 && age <= 100) patch.age = age;
    const heightCm = num("heightCm");
    if (heightCm && heightCm >= 100 && heightCm <= 240) patch.heightCm = heightCm;
    const weightKg = num("weightKg");
    if (weightKg && weightKg >= 30 && weightKg <= 300) patch.weightKg = weightKg;
    const level = str("level");
    if (level) patch.level = level;
    const goal = str("goal");
    if (goal) patch.goal = goal;
    const activity = str("activity");
    if (activity) patch.activity = activity;
    const diet = str("diet");
    if (diet) patch.diet = diet;
    const location = str("location");
    if (location && ["casa", "gimnasio", "ambos"].includes(location)) patch.location = location;
    if (Array.isArray(b.equipment)) patch.equipment = b.equipment.map(String);
    if (b.measurements && typeof b.measurements === "object")
      patch.measurements = b.measurements as Record<string, number>;
    if (Array.isArray(b.readTips)) patch.readTips = b.readTips.map(Number);
    if (typeof b.notifyEnabled === "boolean") patch.notifyEnabled = b.notifyEnabled;
    if (b.notifyHour !== undefined) patch.notifyHour = Number(b.notifyHour) || 8;
    if (typeof b.soundEnabled === "boolean") patch.soundEnabled = b.soundEnabled;
    if (typeof b.password === "string" && b.password.length >= 6)
      patch.passwordHash = hashPassword(b.password);

    if (!Object.keys(patch).length)
      return NextResponse.json({ error: "No hay cambios que guardar." }, { status: 400 });

    const updated = await db.update(users).set(patch).where(eq(users.id, user.id)).returning();
    return NextResponse.json({ user: publicUser(updated[0]) });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error inesperado.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
