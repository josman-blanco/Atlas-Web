import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { checkins } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import ProgressClient from "@/components/ProgressClient";

export const dynamic = "force-dynamic";

export default async function ProgresoPage() {
  const user = await requireUser();
  const rows = await db
    .select()
    .from(checkins)
    .where(eq(checkins.userId, user.id))
    .orderBy(desc(checkins.weekStart));

  return (
    <ProgressClient
      checkins={rows.map((c) => ({
        id: c.id,
        weekStart: c.weekStart,
        weightKg: c.weightKg,
        waist: c.waist,
        hip: c.hip,
        arm: c.arm,
        thigh: c.thigh,
        energy: c.energy,
        sleep: c.sleep,
        notes: c.notes,
      }))}
      profile={{
        sex: user.sex,
        age: user.age,
        heightCm: user.heightCm,
        weightKg: user.weightKg,
        activity: user.activity,
        goal: user.goal,
        measurements: user.measurements ?? {},
      }}
    />
  );
}
