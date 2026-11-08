import { desc } from "drizzle-orm";
import { db } from "@/db";
import { posts, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import AdminPosts from "@/components/admin/AdminPosts";
import AdminUsers from "@/components/admin/AdminUsers";
import { Badge, Empty } from "@/components/ui";
import Pictogram from "@/components/Pictogram";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await requireUser();

  if (user.role !== "admin") {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
        <Empty
          icon={<Pictogram name="plancha" className="h-20 w-20" width={8} />}
          title="Zona restringida"
          text="Este panel es solo para administradores. Si necesitas acceso, pídeselo al administrador de la cuenta."
          action={
            <Link href="/app" className="inline-flex h-11 items-center bg-ink px-5 text-[13px] font-bold uppercase text-paper">
              Volver al panel
            </Link>
          }
        />
      </div>
    );
  }

  const [allPosts, allUsers] = await Promise.all([
    db.select().from(posts).orderBy(desc(posts.pinned), desc(posts.createdAt)),
    db.select().from(users).orderBy(desc(users.createdAt)),
  ]);

  const authors = new Map(allUsers.map((u) => [u.id, u.name]));
  const vipCount = allUsers.filter((u) => u.isVip).length;
  const vipPosts = allPosts.filter((p) => p.visibility === "vip").length;

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      <div className="rule-b flex flex-wrap items-end justify-between gap-4 pb-4">
        <div className="flex items-start gap-4">
          <span className="tnum mt-1.5 text-[13px] text-verm">11</span>
          <div>
            <h1 className="text-[clamp(1.75rem,5vw,2.75rem)]">Panel de administración</h1>
            <p className="mt-2 max-w-xl text-[15px] text-warm">
              Publica contenido (texto, imagen, GIF, vídeo de YouTube, audio o cronómetro), decide si es público o VIP
              y gestiona las cuentas y los accesos VIP.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone="ink">{allUsers.length} usuarios</Badge>
          <Badge tone="ochre">{vipCount} VIP</Badge>
          <Badge tone="court">{allPosts.length} publicaciones</Badge>
          <Badge tone="verm">{vipPosts} privadas</Badge>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <AdminPosts
          initial={allPosts.map((p) => ({ ...p, createdAt: p.createdAt.toISOString() }))}
          authorNames={Object.fromEntries(allUsers.map((u) => [u.id, u.name]))}
          meId={user.id}
        />
        <AdminUsers
          initial={allUsers.map((u) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            role: u.role,
            isVip: u.isVip,
            level: u.level,
            goal: u.goal,
            location: u.location,
            weightKg: u.weightKg,
            createdAt: u.createdAt.toISOString(),
          }))}
          meId={user.id}
        />
      </div>
    </div>
  );
}
