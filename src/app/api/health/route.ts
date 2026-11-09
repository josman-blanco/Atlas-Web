import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { ensureDatabase } from "@/db/bootstrap";
import { explainError } from "@/server/errors";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  try {
    await ensureDatabase();
    await db.execute(sql`SELECT 1`);
    return NextResponse.json({ ok: true, database: "conectada", schema: "preparado" }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return NextResponse.json({ ok: false, error: explainError(error) }, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
