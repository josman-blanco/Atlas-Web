import Link from "next/link";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { posts, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import PostCard from "@/components/PostCard";
import { Badge, Empty, Ficha } from "@/components/ui";
import Pictogram from "@/components/Pictogram";

export const dynamic = "force-dynamic";

const BENEFITS = [
  { t: "Vídeos y audios exclusivos", d: "Rutinas guiadas y sesiones de respiración que no aparecen en el feed público.", p: "polea" },
  { t: "Cronómetros y plantillas", d: "Descansos, intervalos y bloques listos para usar mientras entrenas.", p: "gemelos" },
  { t: "Revisión de tu técnica", d: "Material de apoyo con la fuente original de cada recomendación.", p: "estirar" },
];

export default async function VipPage() {
  const user = await requireUser();
  const isVip = user.isVip || user.role === "admin";

  if (!isVip) {
    return (
      <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
        <div className="rule-b flex items-start gap-4 pb-4">
          <span className="tnum mt-1.5 text-[13px] text-verm">06</span>
          <div>
            <h1 className="text-[clamp(1.75rem,5vw,2.75rem)]">Zona VIP</h1>
            <p className="mt-2 max-w-xl text-[15px] text-warm">Contenido privado para usuarios con acceso VIP.</p>
          </div>
        </div>

        <section className="grain mt-8 bg-ink px-6 py-12 text-center text-paper">
          <Pictogram name="peso_muerto" className="mx-auto h-24 w-24 text-ochre" width={8} />
          <h2 className="mt-6 text-[clamp(1.6rem,5vw,2.5rem)]">Zona privada</h2>
          <p className="mx-auto mt-3 max-w-md text-[15.5px] text-paper/70">
            Hola {user.name.split(" ")[0]}, tu cuenta todavía no tiene acceso VIP. El administrador puede
            activártelo desde el panel de usuarios.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/app/comunidad"
              className="inline-flex h-12 items-center border border-white/40 px-6 text-[13px] font-bold uppercase tracking-wider hover:bg-paper hover:text-ink"
            >
              Ver contenido público
            </Link>
          </div>
        </section>

        <div className="mt-8 grid gap-px bg-rule sm:grid-cols-3">
          {BENEFITS.map((b) => (
            <article key={b.t} className="bg-paper-2 p-5">
              <Pictogram name={b.p} className="h-14 w-14" width={9} />
              <h3 className="mt-4 text-[16px]">{b.t}</h3>
              <p className="mt-1.5 text-[14px] text-warm">{b.d}</p>
            </article>
          ))}
        </div>
      </div>
    );
  }

  const all = await db.select().from(posts).orderBy(desc(posts.pinned), desc(posts.createdAt));
  const authors = await db.select({ id: users.id, name: users.name }).from(users);
  const nameOf = new Map(authors.map((a) => [a.id, a.name]));
  const vipPosts = all.filter((p) => p.visibility === "vip");

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      <div className="rule-b flex flex-wrap items-end justify-between gap-4 pb-4">
        <div className="flex items-start gap-4">
          <span className="tnum mt-1.5 text-[13px] text-verm">06</span>
          <div>
            <h1 className="text-[clamp(1.75rem,5vw,2.75rem)]">Zona VIP</h1>
            <p className="mt-2 max-w-xl text-[15px] text-warm">
              Tus publicaciones privadas: vídeos, audios y cronómetros exclusivos con su fuente.
            </p>
          </div>
        </div>
        <Badge tone="ochre">Acceso activo</Badge>
      </div>

      {vipPosts.length === 0 ? (
        <div className="mt-8">
          <Empty
            icon={<Pictogram name="estirar" className="h-20 w-20" width={8} />}
            title="La zona VIP está vacía"
            text="Cuando el administrador publique contenido marcado como VIP aparecerá aquí."
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {vipPosts.map((p) => (
            <PostCard
              key={p.id}
              post={{ ...p, createdAt: p.createdAt.toISOString(), authorName: nameOf.get(p.authorId) ?? "" }}
            />
          ))}
        </div>
      )}

      <section className="mt-10">
        <Ficha num="07 · TODO EL CONTENIDO">
          <div className="p-5">
            <h2 className="text-[18px]">También puedes ver el feed completo</h2>
            <p className="mt-1.5 text-[15px] text-warm">
              Al tener acceso VIP, las publicaciones marcadas como privadas se desbloquean también en la comunidad.
            </p>
            <Link href="/app/comunidad" className="label mt-3 inline-block text-verm hover:underline">
              Ir a la comunidad →
            </Link>
          </div>
        </Ficha>
      </section>
    </div>
  );
}
