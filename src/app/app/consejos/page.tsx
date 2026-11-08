import { db } from "@/db";
import { tips } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import TipsClient from "@/components/TipsClient";

export const dynamic = "force-dynamic";

export default async function ConsejosPage() {
  const user = await requireUser();
  const rows = await db.select().from(tips).orderBy(tips.id);

  return (
    <TipsClient
      readIds={user.readTips ?? []}
      initial={rows.map((t) => ({
        id: t.id,
        title: t.title,
        body: t.body,
        category: t.category,
        level: t.level,
        goal: t.goal,
      }))}
    />
  );
}
