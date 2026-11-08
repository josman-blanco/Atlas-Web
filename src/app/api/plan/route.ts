import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getPlan, saveSession, catalog, pickExercises } from "@/server/plan";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sesión caducada." }, { status: 401 });
  try {
    const plan = await getPlan(user);
    return NextResponse.json({ plan });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "No se pudo calcular el plan." },
      { status: 400 },
    );
  }
}

/** El reproductor de entreno registra la sesión al terminar. */
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sesión caducada." }, { status: 401 });
  try {
    const b = await req.json();
    const log = await saveSession(user.id, {
      id: b.routineId ? Number(b.routineId) : undefined,
      name: String(b.name ?? "Sesión"),
      duration: Number(b.duration) || 0,
      kcal: Number(b.kcal) || 0,
      exercises: Array.isArray(b.exercises) ? b.exercises : [],
    });
    return NextResponse.json({ item: log }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "No se pudo guardar la sesión." },
      { status: 400 },
    );
  }
}

/** Propuesta de reajuste semanal: sugiere ejercicios acordes al nuevo estado. */
export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sesión caducada." }, { status: 401 });
  try {
    const b = await req.json();
    const list = await catalog(user.id);
    const focus = String(b.focus ?? "Cuerpo completo");
    const place = b.location === "gimnasio" || b.location === "casa" ? String(b.location) : user.location === "gimnasio" ? "gimnasio" : "casa";
    const picked = pickExercises(
      list,
      focus,
      user.level,
      user.equipment,
      Number(b.count) || 5,
      place as "casa" | "gimnasio",
    );
    return NextResponse.json({
      suggestions: picked.map((e) => ({
        id: e.id,
        name: e.name,
        muscle: e.muscle,
        level: e.level,
        pictogram: e.pictogram,
        equipment: e.equipment,
      })),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sin sugerencias." },
      { status: 400 },
    );
  }
}
