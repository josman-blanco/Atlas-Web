import { desc } from "drizzle-orm";
import { db } from "@/db";
import { posts, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import PostCard from "@/components/PostCard";
import { Badge, Empty } from "@/components/ui";
import Pictogram from "@/components/Pictogram";

export const dynamic = "force-dynamic";

export default async function ComunidadPage() {
  const user = await requireUser();
  const all = await db.select().from(posts).orderBy(desc(posts.pinned), desc(posts.createdAt));
  const authors = await db.select({ id: users.id, name: users.name }).from(users);
  const nameOf = new Map(authors.map((a) => [a.id, a.name]));

  const canSeeVip = user.isVip || user.role === "admin";
  const visible = all.filter((p) => p.visibility === "publica" || canSeeVip);
  const hidden = all.filter((p) => p.visibility === "vip").length - visible.filter((p) => p.visibility === "vip").length;

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      <div className="rule-b flex flex-wrap items-end justify-between gap-4 pb-4">
        <div className="flex items-start gap-4">
          <span className="tnum mt-1.5 text-[13px] text-verm">05</span>
          <div>
            <h1 className="text-[clamp(1.75rem,5vw,2.75rem)]">Comunidad</h1>
            <p className="mt-2 max-w-xl text-[15px] text-warm">
              Publicaciones del entrenador: texto, imágenes, GIF, vídeos de YouTube, audios y cronómetros, con la
              fuente original de cada dato.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="court">{visible.filter((p) => p.visibility === "publica").length} públicas</Badge>
          <Badge tone="ochre">{visible.filter((p) => p.visibility === "vip").length} VIP</Badge>
        </div>
      </div>

      {hidden > 0 && !canSeeVip ? (
        <div className="mt-5 flex flex-wrap items-center gap-3 border border-ochre bg-ochre/10 px-4 py-3">
          <Pictogram name="peso_muerto" className="h-10 w-10 text-ochre" width={9} />
          <p className="flex-1 text-[14.5px] text-ink/85">
            Hay <strong>{hidden}</strong> publicaciones VIP ocultas.{" "}
            <a href="/app/vip" className="font-semibold text-verm underline underline-offset-4">
              Entra en la zona VIP
            </a>{" "}
            para desbloquearlas.
          </p>
        </div>
      ) : null}

      {visible.length === 0 ? (
        <div className="mt-8">
          <Empty
            icon={<Pictogram name="respirar" className="h-20 w-20" width={8} />}
            title="Todavía no hay publicaciones"
            text="El administrador aún no ha publicado nada en la comunidad."
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {visible.map((p) => (
            <PostCard
              key={p.id}
              post={{
                ...p,
                createdAt: p.createdAt.toISOString(),
                authorName: nameOf.get(p.authorId) ?? "",
              }}
              locked={p.visibility === "vip" && !canSeeVip}
            />
          ))}
        </div>
      )}
    </div>
  );
}
