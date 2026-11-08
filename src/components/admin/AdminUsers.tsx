"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Trash2 } from "lucide-react";
import { apiFetch, message } from "@/lib/api";
import { cx } from "@/components/ui";
import { Spinner, Toast } from "@/components/ui";

type Row = {
  id: number;
  name: string;
  email: string;
  role: string;
  isVip: boolean;
  level: string;
  goal: string;
  location: string;
  weightKg: number;
  createdAt: string;
};

export default function AdminUsers({ initial, meId }: { initial: Row[]; meId: number }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [q, setQ] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const notify = (kind: "ok" | "error", text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 3500);
  };

  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return items;
    return items.filter((u) => u.name.toLowerCase().includes(n) || u.email.toLowerCase().includes(n));
  }, [items, q]);

  async function patch(id: number, data: Record<string, unknown>, label: string) {
    const snapshot = items;
    setBusyId(id);
    setItems((l) => l.map((u) => (u.id === id ? { ...u, ...data } : u))); // optimista
    try {
      await apiFetch("/api/admin/users", { method: "PATCH", json: { id, ...data } });
      notify("ok", label);
      router.refresh();
    } catch (err) {
      setItems(snapshot);
      notify("error", message(err));
    } finally {
      setBusyId(null);
    }
  }

  async function remove(u: Row) {
    if (!window.confirm(`¿Eliminar la cuenta de ${u.name} (${u.email})? Se borrarán también sus rutinas y registros.`)) return;
    const snapshot = items;
    setBusyId(u.id);
    setItems((l) => l.filter((x) => x.id !== u.id));
    try {
      await apiFetch("/api/admin/users", { method: "DELETE", json: { id: u.id } });
      notify("ok", "Usuario eliminado.");
      router.refresh();
    } catch (err) {
      setItems(snapshot);
      notify("error", message(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="border border-rule bg-paper-2">
      <div className="rule-b flex items-center justify-between px-5 py-3">
        <div className="flex items-baseline gap-3">
          <h2 className="text-[19px]">Usuarios</h2>
          <span className="tnum text-[12px] text-warm">{items.length}</span>
        </div>
        <span className="tnum text-[12px] text-warm">
          {items.filter((u) => u.isVip).length} vip
        </span>
      </div>

      <div className="border-b border-rule p-4">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-warm" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nombre o correo…"
            className="h-10 w-full border border-rule bg-paper pl-9 pr-3 text-[15px] placeholder:text-warm focus:border-ink focus:outline-none"
          />
        </div>
      </div>

      {toast ? (
        <div className="px-4 pt-4">
          <Toast kind={toast.kind}>{toast.text}</Toast>
        </div>
      ) : null}

      <div className="max-h-[70vh] overflow-y-auto">
        {filtered.length === 0 ? (
          <p className="p-8 text-center text-[14.5px] text-warm">Ningún usuario coincide con «{q}».</p>
        ) : (
          <ul className="divide-y divide-rule">
            {filtered.map((u) => (
              <li key={u.id} className="px-4 py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[15.5px] font-semibold">{u.name}</h3>
                      {u.id === meId ? <span className="label text-verm">tú</span> : null}
                      {u.role === "admin" ? (
                        <span className="label border border-ink px-1.5 py-[2px] leading-none">admin</span>
                      ) : null}
                      <span
                        className={cx(
                          "label border px-1.5 py-[2px] leading-none",
                          u.isVip ? "border-ochre text-ink" : "border-rule text-warm",
                        )}
                      >
                        {u.isVip ? "vip" : "estándar"}
                      </span>
                    </div>
                    <p className="truncate text-[13.5px] text-warm">{u.email}</p>
                    <p className="tnum mt-0.5 text-[12px] text-warm">
                      {u.level} · {u.goal} · {u.location} · {u.weightKg} kg
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {busyId === u.id ? <Spinner className="h-4 w-4 text-warm" /> : null}
                    <button
                      onClick={() => patch(u.id, { isVip: !u.isVip }, u.isVip ? `${u.name} ya no es VIP.` : `${u.name} ahora es VIP.`)}
                      disabled={busyId === u.id}
                      className={cx(
                        "h-9 px-3 text-[12px] font-bold uppercase tracking-wide transition-colors disabled:opacity-40",
                        u.isVip ? "border border-ochre text-ink hover:bg-ochre hover:text-ink" : "border border-ochre bg-ochre text-ink hover:opacity-85",
                      )}
                    >
                      {u.isVip ? "Quitar VIP" : "Hacer VIP"}
                    </button>
                    <button
                      onClick={() =>
                        patch(
                          u.id,
                          { role: u.role === "admin" ? "user" : "admin" },
                          u.role === "admin" ? `${u.name} deja de ser admin.` : `${u.name} es ahora administrador.`,
                        )
                      }
                      disabled={busyId === u.id || u.id === meId}
                      className="h-9 border border-ink px-3 text-[12px] font-bold uppercase tracking-wide hover:bg-ink hover:text-paper disabled:opacity-40"
                    >
                      {u.role === "admin" ? "Quitar rol" : "Hacer admin"}
                    </button>
                    <button
                      onClick={() => remove(u)}
                      disabled={busyId === u.id || u.id === meId}
                      aria-label={`Eliminar ${u.name}`}
                      className="p-2 text-warm transition-colors hover:text-verm disabled:opacity-40"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
