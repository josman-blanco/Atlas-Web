import { or, isNull, eq } from "drizzle-orm";
import { db } from "@/db";
import { exercises } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import ExercisesClient from "@/components/ExercisesClient";

export const dynamic = "force-dynamic";

export default async function EjerciciosPage() {
  const user = await requireUser();
  const rows = await db
    .select()
    .from(exercises)
    .where(or(isNull(exercises.userId), eq(exercises.userId, user.id)))
    .orderBy(exercises.name);

  return (
    <ExercisesClient
      canEdit
      initial={rows.map((e) => ({
        id: e.id,
        name: e.name,
        muscle: e.muscle,
        level: e.level,
        equipment: e.equipment,
        location: e.location,
        pictogram: e.pictogram,
        description: e.description,
        kcalMin: e.kcalMin,
        custom: e.custom,
      }))}
    />
  );
}
