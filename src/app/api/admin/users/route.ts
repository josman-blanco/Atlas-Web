import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { explainError } from "@/server/errors";

/** Panel de administración de usuarios (solo rol admin). */
async function requireAdmin() {
  const user = await getSessionUser();
  if (!user) return { error: "Sesión caducada.", status: 401 as const };
  if (user.role !== "admin") return { error: "Se requiere rol de administrador.", status: 403 as const };
  return { user };
}

export async function GET() {
  const admin = await requireAdmin();
  if ("error" in admin) return NextResponse.json({ error: admin.error }, { status: admin.status });
  try {
    const rows = await db.select().from(users).orderBy(desc(users.createdAt));
    const safe = rows.map(({ passwordHash: _ph, ...rest }) => {
      void _ph;
      return rest;
    });
    return NextResponse.json({ items: safe, me: admin.user.id });
  } catch (err) {
    return NextResponse.json({ error: explainError(err) }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if ("error" in admin) return NextResponse.json({ error: admin.error }, { status: admin.status });
  try {
    const b = await req.json();
    const id = Number(b.id);
    if (!id) return NextResponse.json({ error: "Falta el usuario." }, { status: 400 });
    if (id === admin.user.id && b.role !== undefined && b.role !== "admin")
      return NextResponse.json({ error: "No puedes quitarte el rol de administrador a ti mismo." }, { status: 400 });

    const patch: Partial<typeof users.$inferInsert> = {};
    if (typeof b.isVip === "boolean") patch.isVip = b.isVip;
    if (typeof b.role === "string" && ["user", "admin"].includes(b.role)) patch.role = b.role;
    if (typeof b.level === "string" && b.level) patch.level = b.level;
    if (typeof b.goal === "string" && b.goal) patch.goal = b.goal;
    if (typeof b.location === "string" && ["casa", "gimnasio", "ambos"].includes(b.location))
      patch.location = b.location;
    if (typeof b.name === "string" && b.name.trim().length >= 2) patch.name = b.name.trim();
    if (typeof b.weightKg === "number" && b.weightKg > 0) patch.weightKg = b.weightKg;

    if (!Object.keys(patch).length)
      return NextResponse.json({ error: "No hay cambios que guardar." }, { status: 400 });

    const rows = await db.update(users).set(patch).where(eq(users.id, id)).returning();
    if (!rows[0]) return NextResponse.json({ error: "Usuario no encontrado." }, { status: 404 });
    const { passwordHash: _ph, ...safe } = rows[0];
    void _ph;
    return NextResponse.json({ item: safe });
  } catch (err) {
    return NextResponse.json({ error: explainError(err) }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if ("error" in admin) return NextResponse.json({ error: admin.error }, { status: admin.status });
  try {
    const b = await req.json();
    const id = Number(b.id);
    if (!id) return NextResponse.json({ error: "Falta el usuario." }, { status: 400 });
    if (id === admin.user.id)
      return NextResponse.json({ error: "No puedes eliminar tu propia cuenta desde aquí." }, { status: 400 });
    const rows = await db.delete(users).where(eq(users.id, id)).returning();
    if (!rows[0]) return NextResponse.json({ error: "Usuario no encontrado." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: explainError(err) }, { status: 400 });
  }
}
