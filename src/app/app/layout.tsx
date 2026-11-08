import type { Metadata } from "next";
import Shell from "@/components/Shell";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Panel" };
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <Shell
      user={{
        name: user.name,
        level: user.level,
        goal: user.goal,
        email: user.email,
        role: user.role,
        isVip: user.isVip,
      }}
    >
      {children}
    </Shell>
  );
}
