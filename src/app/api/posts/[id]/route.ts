import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { explainError } from "@/server/errors";

type Ctx = { params: Promise<{ id: string }> };

async function canManage(role: string, id: number, authorId: number, userId: number) {
  if (role === "admin") return true;
  return authorId === userId;
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sesión caducada." }, { status: 401 });
  try {
    const found = await db.select().from(posts).where(eq(posts.id, Number(id))).limit(1);
    const post = found[0];
    if (!post) return NextResponse.json({ error: "Publicación no encontrada." }, { status: 404 });
    if (!(await canManage(user.role, post.id, post.authorId, user.id)))
      return NextResponse.json({ error: "No tienes permiso para editarla." }, { status: 403 });

    const b = await req.json();
    const patch: Partial<typeof posts.$inferInsert> = {};
    const s = (k: string) => (typeof b[k] === "string" ? (b[k] as string).trim() : undefined);
    if (b.title !== undefined) patch.title = s("title") ?? post.title;
    if (b.body !== undefined) patch.body = s("body") ?? "";
    if (b.kind !== undefined) patch.kind = s("kind") ?? post.kind;
    if (b.mediaUrl !== undefined) patch.mediaUrl = s("mediaUrl") ?? "";
    if (b.youtubeUrl !== undefined) patch.youtubeUrl = s("youtubeUrl") ?? "";
    if (b.audioUrl !== undefined) patch.audioUrl = s("audioUrl") ?? "";
    if (b.sourceUrl !== undefined) patch.sourceUrl = s("sourceUrl") ?? "";
    if (b.sourceName !== undefined) patch.sourceName = s("sourceName") ?? "";
    if (b.visibility !== undefined) patch.visibility = s("visibility") === "vip" ? "vip" : "publica";
    if (b.timerSeconds !== undefined)
      patch.timerSeconds = Math.min(3600, Math.max(5, Number(b.timerSeconds) || 60));
    if (b.pinned !== undefined) patch.pinned = b.pinned === true;

    if (!Object.keys(patch).length)
      return NextResponse.json({ error: "No hay cambios que guardar." }, { status: 400 });

    const rows = await db
      .update(posts)
      .set(patch)
      .where(eq(posts.id, post.id))
      .returning();
    return NextResponse.json({ item: rows[0] });
  } catch (err) {
    return NextResponse.json({ error: explainError(err) }, { status: 400 });
  }
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sesión caducada." }, { status: 401 });
  try {
    const found = await db.select().from(posts).where(eq(posts.id, Number(id))).limit(1);
    const post = found[0];
    if (!post) return NextResponse.json({ error: "Publicación no encontrada." }, { status: 404 });
    if (!(await canManage(user.role, post.id, post.authorId, user.id)))
      return NextResponse.json({ error: "No tienes permiso para borrarla." }, { status: 403 });

    await db.delete(posts).where(and(eq(posts.id, post.id)));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: explainError(err) }, { status: 400 });
  }
}
