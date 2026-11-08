"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenCheck,
  Building2,
  Dumbbell,
  Flame,
  LayoutGrid,
  Lightbulb,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Utensils,
  Users,
  X,
} from "lucide-react";
import Pictogram from "@/components/Pictogram";
import { cx } from "@/components/ui";
import { apiFetch } from "@/lib/api";

type NavItem = {
  num: string;
  href: string;
  label: string;
  icon: typeof LayoutGrid;
  vipOnly?: boolean;
  adminOnly?: boolean;
};

const NAV: NavItem[] = [
  { num: "01", href: "/app", label: "Inicio", icon: LayoutGrid },
  { num: "02", href: "/app/rutinas", label: "Rutinas", icon: Dumbbell },
  { num: "03", href: "/app/ejercicios", label: "Ejercicios", icon: BookOpenCheck },
  { num: "04", href: "/app/gimnasio", label: "Gimnasio", icon: Building2 },
  { num: "05", href: "/app/comunidad", label: "Comunidad", icon: Users },
  { num: "06", href: "/app/vip", label: "Zona VIP", icon: Sparkles, vipOnly: true },
  { num: "07", href: "/app/alimentacion", label: "Alimentación", icon: Utensils },
  { num: "08", href: "/app/progreso", label: "Progreso", icon: TrendingUp },
  { num: "09", href: "/app/consejos", label: "Consejos", icon: Lightbulb },
  { num: "10", href: "/app/ajustes", label: "Ajustes", icon: Settings },
  { num: "11", href: "/app/admin", label: "Administración", icon: ShieldCheck, adminOnly: true },
];

const MOBILE_HREFS = ["/app", "/app/rutinas", "/app/alimentacion", "/app/progreso"];

function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-label="ATLAS" role="img">
      <rect x="1" y="1" width="38" height="38" fill="none" stroke="currentColor" strokeWidth="2" />
      <rect x="6" y="18" width="4" height="14" fill="currentColor" />
      <rect x="30" y="18" width="4" height="14" fill="currentColor" />
      <rect x="11" y="14" width="4" height="22" fill="currentColor" />
      <rect x="25" y="14" width="4" height="22" fill="currentColor" />
      <rect x="15" y="24" width="10" height="4" fill="currentColor" />
      <circle cx="20" cy="9" r="4" fill="currentColor" />
    </svg>
  );
}

export default function Shell({
  children,
  user,
}: {
  children: React.ReactNode;
  user: { name: string; level: string; goal: string; email: string; role?: string; isVip?: boolean };
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [online, setOnline] = useState(true);

  const isAdmin = user.role === "admin";
  const isVip = Boolean(user.isVip) || isAdmin;
  const nav = NAV.filter((n) => (!n.vipOnly || isVip) && (!n.adminOnly || isAdmin));

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  async function logout() {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } finally {
      window.location.href = "/login";
    }
  }

  const initials = user.name
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  const rail = (
    <nav className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <Logo />
        <div className="leading-none">
          <div className="font-display text-[17px] tracking-tight text-paper">ATLAS</div>
          <div className="label mt-1 text-[9px] text-warm">Entrenador en casa y gimnasio</div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-3">
        {nav.map((item) => {
          const active = pathname === item.href || (item.href !== "/app" && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cx(
                "group relative flex items-center gap-3 px-5 py-2.5 text-[14px] transition-colors",
                active ? "text-paper" : "text-warm hover:text-paper",
              )}
            >
              <span
                className={cx(
                  "absolute left-0 top-0 h-full w-[3px] transition-all",
                  active ? "bg-verm" : "bg-transparent group-hover:bg-white/20",
                )}
              />
              <span className={cx("tnum text-[11px]", active ? "text-verm" : "text-white/30")}>{item.num}</span>
              <Icon size={16} strokeWidth={2} />
              <span className="font-medium tracking-wide">{item.label}</span>
              {item.vipOnly ? <span className="label ml-auto text-ochre">vip</span> : null}
              {item.adminOnly ? <span className="label ml-auto text-verm">adm</span> : null}
            </Link>
          );
        })}
      </div>

      <div className="border-t border-white/10 px-5 py-4">
        <div className="mb-3 flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-verm text-[13px] font-bold text-white">
            {initials}
          </span>
          <div className="min-w-0">
            <div className="truncate text-[14px] font-semibold text-paper">{user.name}</div>
            <div className="label truncate text-[9px] text-warm">
              {user.level} · {user.goal}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span
            className={cx("label flex items-center gap-1.5 text-[9px]", online ? "text-court" : "text-ochre")}
          >
            <span className={cx("h-1.5 w-1.5 rounded-full", online ? "bg-court" : "bg-ochre")} />
            {online ? "Conectado" : "Sin conexión · datos locales"}
          </span>
          <button
            onClick={logout}
            className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-warm transition-colors hover:text-verm"
          >
            <LogOut size={13} /> Salir
          </button>
        </div>
      </div>
    </nav>
  );

  const mobileNav = NAV.filter(
    (n) => MOBILE_HREFS.includes(n.href) && (!n.vipOnly || isVip) && (!n.adminOnly || isAdmin),
  );

  return (
    <div className="min-h-screen bg-paper">
      {/* Rail lateral fijo (escritorio) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col bg-ink lg:flex">{rail}</aside>

      {/* Barra superior (móvil) */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-rule bg-ink px-4 py-3 text-paper lg:hidden">
        <Link href="/app" className="flex items-center gap-2.5">
          <Logo size={22} />
          <span className="font-display text-[15px]">ATLAS</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/app/entrenar"
            className="flex h-9 items-center gap-1.5 bg-verm px-3 text-[12px] font-bold uppercase text-white"
          >
            <Flame size={14} /> Entrenar
          </Link>
          <button onClick={() => setOpen((v) => !v)} aria-label="Abrir menú" className="text-paper">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal>
          <div className="absolute inset-0 bg-ink/60" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[80%] max-w-[300px] bg-ink">{rail}</div>
        </div>
      ) : null}

      <main className="pb-24 lg:pb-0 lg:pl-[248px]">{children}</main>

      {/* Barra inferior de navegación (móvil) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-rule bg-paper-2 lg:hidden">
        {mobileNav.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cx(
                "flex flex-col items-center gap-1 py-2.5 text-[10px] uppercase tracking-wide",
                active ? "text-verm" : "text-warm",
              )}
            >
              <Icon size={18} strokeWidth={active ? 2.5 : 2} />
              {item.label}
            </Link>
          );
        })}
        <Link
          href="/app/entrenar"
          className={cx(
            "flex flex-col items-center gap-1 py-2.5 text-[10px] uppercase tracking-wide",
            pathname === "/app/entrenar" ? "text-verm" : "text-warm",
          )}
        >
          <Pictogram name="burpee" className="h-[18px] w-[18px]" width={11} />
          Entrenar
        </Link>
      </nav>
    </div>
  );
}
