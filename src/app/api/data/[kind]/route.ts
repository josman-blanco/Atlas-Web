import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { create, list, type Kind } from "@/server/data";

type Ctx = { params: Promise<{ kind: string }> };
const VALID: Kind[] = ["routines", "exercises", "meals", "checkins", "logs", "tips"];

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { kind } = await ctx.params;
  if (!VALID.includes(kind as Kind))
    return NextResponse.json({ error: "Recurso no válido." }, { status: 404 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sesión caducada." }, { status: 401 });
  try {
    const rows = await list(kind as Kind, user.id);
    return NextResponse.json({ items: rows });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al leer los datos." },
      { status: 400 },
    );
  }
}

export async function POST(req: NextRequest, ctx: Ctx) {
  const { kind } = await ctx.params;
  if (!VALID.includes(kind as Kind))
    return NextResponse.json({ error: "Recurso no válido." }, { status: 404 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sesión caducada." }, { status: 401 });
  try {
    const body = await req.json();
    const row = await create(kind as Kind, user.id, body ?? {});
    return NextResponse.json({ item: row }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "No se pudo crear." },
      { status: 400 },
    );
  }
}
