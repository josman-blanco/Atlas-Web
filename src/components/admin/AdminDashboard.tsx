import { desc } from "drizzle-orm";
import { db } from "@/db";
import { posts, users, type User } from "@/db/schema";
import AdminPosts from "@/components/admin/AdminPosts";
import AdminUsers from "@/components/admin/AdminUsers";
import { Badge } from "@/components/ui";

export default async function AdminDashboard({ user }: { user: User }) {
  const [allPosts, allUsers] = await Promise.all([
    db.select().from(posts).orderBy(desc(posts.pinned), desc(posts.createdAt)),
    db.select().from(users).orderBy(desc(users.createdAt)),
  ]);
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
              Publica contenido, gestiona las cuentas y activa los accesos a las zonas VIP.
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
            id: u.id, name: u.name, email: u.email, role: u.role, isVip: u.isVip,
            level: u.level, goal: u.goal, location: u.location, weightKg: u.weightKg,
            createdAt: u.createdAt.toISOString(),
          }))}
          meId={user.id}
        />
      </div>
    </div>
  );
}
