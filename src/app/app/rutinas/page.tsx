import { eq } from "drizzle-orm";
import { db } from "@/db";
import { exercises, routines } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import RoutinesClient from "@/components/RoutinesClient";

export const dynamic = "force-dynamic";

export default async function RutinasPage() {
  const user = await requireUser();
  const [myRoutines, catalog] = await Promise.all([
    db.select().from(routines).where(eq(routines.userId, user.id)).orderBy(routines.id),
    db.select().from(exercises).orderBy(exercises.name),
  ]);

  return (
    <RoutinesClient
      initial={myRoutines.map((r) => ({
        id: r.id,
        name: r.name,
        day: r.day,
        level: r.level,
        goal: r.goal,
        focus: r.focus,
        location: r.location,
        durationMin: r.durationMin,
        note: r.note,
        exercises: r.exercises ?? [],
      }))}
      defaultLocation={user.location}
      catalog={catalog.map((e) => ({
        id: e.id,
        name: e.name,
        muscle: e.muscle,
        level: e.level,
        equipment: e.equipment,
        pictogram: e.pictogram,
      }))}
      userLevel={user.level}
      userGoal={user.goal}
    />
  );
}
