import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { explainError } from "@/server/errors";

function bodyFrom(b: Record<string, unknown>) {
  const s = (k: string, d = "") => (typeof b[k] === "string" ? (b[k] as string).trim() : d);
  const KINDS = ["texto", "imagen", "gif", "video", "audio", "cronometro"];
  return {
    title: s("title"),
    body: s("body"),
    kind: KINDS.includes(s("kind", "texto")) ? s("kind", "texto") : "texto",
    mediaUrl: s("mediaUrl"),
    youtubeUrl: s("youtubeUrl"),
    audioUrl: s("audioUrl"),
    sourceUrl: s("sourceUrl"),
    sourceName: s("sourceName"),
    visibility: s("visibility", "publica") === "vip" ? "vip" : "publica",
    timerSeconds: Math.min(3600, Math.max(5, Number(b.timerSeconds) || 60)),
    pinned: b.pinned === true,
  };
}

/** Listado seguro: las publicaciones VIP nunca se envían a cuentas sin acceso. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sesión caducada." }, { status: 401 });
  try {
    const canSeeVip = user.isVip || user.role === "admin";
    const rows = await db.select().from(posts)
      .where(canSeeVip ? undefined : eq(posts.visibility, "publica"))
      .orderBy(desc(posts.pinned), desc(posts.createdAt));
    return NextResponse.json({ items: rows });
  } catch (err) {
    return NextResponse.json({ error: explainError(err) }, { status: 400 });
  }
}

/** Alta de publicación: solo administradores. */
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sesión caducada." }, { status: 401 });
  if (user.role !== "admin")
    return NextResponse.json({ error: "Solo el administrador puede publicar." }, { status: 403 });
  try {
    const b = await req.json();
    const data = bodyFrom(b ?? {});
    if (!data.title) return NextResponse.json({ error: "La publicación necesita título." }, { status: 400 });
    const rows = await db
      .insert(posts)
      .values({ ...data, authorId: user.id })
      .returning();
    return NextResponse.json({ item: rows[0] }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: explainError(err) }, { status: 400 });
  }
}
