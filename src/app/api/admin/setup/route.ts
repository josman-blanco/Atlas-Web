import { NextRequest, NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { users, type User } from "@/db/schema";
import { ensureDatabase } from "@/db/bootstrap";
import { createSession, hashPassword, verifyPassword } from "@/lib/auth";
import { generateStarterMeals, generateStarterPlan } from "@/server/plan";
import { explainError } from "@/server/errors";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
class SetupError extends Error {
  constructor(message: string, public status: number) { super(message); }
}
const digest = (value: string) => createHash("sha256").update(value).digest();

/** Alta única. El secreto solo se lee en servidor y nunca tiene valor por defecto. */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const key = typeof body.setupKey === "string" ? body.setupKey.trim() : "";
    const secret = process.env.ADMIN_SETUP_KEY?.trim() ?? "";
    if (secret.length < 16) throw new SetupError("Configura ADMIN_SETUP_KEY en Vercel con al menos 16 caracteres y vuelve a desplegar.", 503);
    if (!key || !timingSafeEqual(digest(key), digest(secret))) throw new SetupError("La clave de configuración no es correcta.", 403);
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    if (name.length < 2 || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200 || password.length < 10 || password.length > 256) {
      throw new SetupError("Revisa el nombre, el correo y la contraseña (entre 10 y 256 caracteres).", 400);
    }
    await ensureDatabase();
    const account = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(74210832)`);
      const existingAdmin = await tx.select({ id: users.id }).from(users).where(eq(users.role, "admin")).limit(1);
      if (existingAdmin.length) throw new SetupError("Ya existe un administrador. Inicia sesión en /admin.", 409);
      const found = await tx.select().from(users).where(eq(users.email, email)).limit(1);
      let result: User;
      if (found[0]) {
        if (!verifyPassword(password, found[0].passwordHash)) throw new SetupError("Esa cuenta ya existe. Introduce su contraseña actual; no se restablecerá automáticamente.", 403);
        const updated = await tx.update(users).set({ role: "admin", isVip: true }).where(eq(users.id, found[0].id)).returning();
        result = updated[0];
      } else {
        const inserted = await tx.insert(users).values({ name, email, passwordHash: hashPassword(password), role: "admin", isVip: true }).returning();
        result = inserted[0];
        await generateStarterPlan(result, tx);
        await generateStarterMeals(result, tx);
      }
      return result;
    });
    await createSession(account.id);
    return NextResponse.json({ ok: true, redirect: "/admin" }, { status: 201 });
  } catch (error) {
    if (error instanceof SetupError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: explainError(error) }, { status: 503 });
  }
}
