import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { create, remove, update, type Kind } from "@/server/data";

type Ctx = { params: Promise<{ kind: string; id: string }> };
const VALID: Kind[] = ["routines", "exercises", "meals", "checkins", "logs", "tips"];

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { kind, id } = await ctx.params;
  if (!VALID.includes(kind as Kind))
    return NextResponse.json({ error: "Recurso no válido." }, { status: 404 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sesión caducada." }, { status: 401 });
  const { list } = await import("@/server/data");
  const rows = (await list(kind as Kind, user.id)) as Array<{ id: number }>;
  const found = rows.find((r) => r.id === Number(id));
  if (!found) return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  return NextResponse.json({ item: found });
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const { kind, id } = await ctx.params;
  if (!VALID.includes(kind as Kind))
    return NextResponse.json({ error: "Recurso no válido." }, { status: 404 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sesión caducada." }, { status: 401 });
  try {
    const body = await req.json();
    const row = await update(kind as Kind, user.id, Number(id), body ?? {});
    if (!row) return NextResponse.json({ error: "No encontrado." }, { status: 404 });
    return NextResponse.json({ item: row });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "No se pudo actualizar." },
      { status: 400 },
    );
  }
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const { kind, id } = await ctx.params;
  if (!VALID.includes(kind as Kind))
    return NextResponse.json({ error: "Recurso no válido." }, { status: 404 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sesión caducada." }, { status: 401 });
  try {
    const ok = await remove(kind as Kind, user.id, Number(id));
    if (!ok) return NextResponse.json({ error: "No encontrado." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "No se pudo borrar." },
      { status: 400 },
    );
  }
}
