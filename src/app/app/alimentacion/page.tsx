import { eq } from "drizzle-orm";
import { db } from "@/db";
import { meals } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { targets } from "@/lib/fitness";
import NutritionClient from "@/components/NutritionClient";

export const dynamic = "force-dynamic";

export default async function AlimentacionPage() {
  const user = await requireUser();
  const rows = await db.select().from(meals).where(eq(meals.userId, user.id)).orderBy(meals.id);
  const tg = targets(user.sex, user.weightKg, user.heightCm, user.age, user.activity, user.goal);

  return (
    <NutritionClient
      weightKg={user.weightKg}
      targets={tg}
      initial={rows.map((m) => ({
        id: m.id,
        name: m.name,
        type: m.type,
        time: m.time,
        calories: m.calories,
        protein: m.protein,
        carbs: m.carbs,
        fat: m.fat,
        notes: m.notes,
      }))}
    />
  );
}
