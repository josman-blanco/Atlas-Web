import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ensureDatabase } from "@/db/bootstrap";
import { getSessionUser } from "@/lib/auth";
import { explainError } from "@/server/errors";
import Shell from "@/components/Shell";
import AdminDashboard from "@/components/admin/AdminDashboard";
import AdminSetup from "@/components/admin/AdminSetup";
import { Empty } from "@/components/ui";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const metadata = { title: "Administración" };

export default async function AdminPage() {
  let user;
  let hasAdmin = false;
  try {
    await ensureDatabase();
    user = await getSessionUser();
    const admins = await db.select({ id: users.id }).from(users).where(eq(users.role, "admin")).limit(1);
    hasAdmin = admins.length > 0;
  } catch (error) {
    return (
      <main className="mx-auto max-w-2xl px-5 py-16">
        <Link href="/" className="font-display text-xl">ATLAS</Link>
        <h1 className="mt-8 text-3xl">Comprobando la conexión</h1>
        <div className="mt-6 border border-verm bg-verm-soft p-5 text-[15px]">{explainError(error)}</div>
        <Link href="/admin" className="mt-6 inline-flex h-12 items-center bg-ink px-6 font-semibold text-paper">Volver a comprobar</Link>
      </main>
    );
  }

  if (!hasAdmin) {
    return <AdminSetup configured={(process.env.ADMIN_SETUP_KEY?.trim().length ?? 0) >= 16} />;
  }
  if (!user) redirect("/login?next=%2Fadmin");
  const shellUser = { name: user.name, email: user.email, level: user.level, goal: user.goal, role: user.role, isVip: user.isVip };

  if (user.role !== "admin") {
    return (
      <Shell user={shellUser}>
        <div className="mx-auto max-w-3xl px-5 py-16">
          <Empty title="Zona restringida" text="Este panel es solo para administradores. Tu cuenta no tiene permisos de administración."
            action={<Link href="/app" className="inline-flex h-11 items-center bg-ink px-5 text-[13px] font-bold uppercase text-paper">Volver a mi entrenamiento</Link>} />
        </div>
      </Shell>
    );
  }
  return <Shell user={shellUser}><AdminDashboard user={user} /></Shell>;
}
