"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { apiFetch, message } from "@/lib/api";
import { MEAL_TYPES } from "@/lib/fitness";
import { Badge, Button, Empty, Field, Input, Meter, Select, Spinner, Textarea, Toast } from "@/components/ui";
import Pictogram from "@/components/Pictogram";

type Meal = {
  id: number;
  name: string;
  type: string;
  time: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  notes: string;
};

type Targets = { kcal: number; protein: number; carbs: number; fat: number; waterL: number };

const blank = { name: "", type: "Almuerzo", time: "14:00", calories: 450, protein: 35, carbs: 55, fat: 15, notes: "" };

const TYPE_TONE: Record<string, string> = {
  Desayuno: "ochre",
  Almuerzo: "verm",
  Cena: "court",
  Tentempié: "neutral",
};

export default function NutritionClient({
  initial,
  targets,
  weightKg,
}: {
  initial: Meal[];
  targets: Targets;
  weightKg: number;
}) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Meal | null>(null);
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const notify = (kind: "ok" | "error", text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 3200);
  };

  const totals = useMemo(
    () =>
      items.reduce(
        (a, m) => ({
          kcal: a.kcal + Number(m.calories),
          protein: a.protein + Number(m.protein),
          carbs: a.carbs + Number(m.carbs),
          fat: a.fat + Number(m.fat),
        }),
        { kcal: 0, protein: 0, carbs: 0, fat: 0 },
      ),
    [items],
  );

  const grouped = useMemo(() => {
    const order = ["Desayuno", "Almuerzo", "Tentempié", "Cena"];
    return order
      .map((type) => ({ type, meals: items.filter((m) => m.type === type) }))
      .filter((g) => g.meals.length > 0);
  }, [items]);

  function openNew(type?: string) {
    setEditing(null);
    setForm({ ...blank, type: type ?? "Almuerzo" });
    setOpen(true);
  }

  function openEdit(m: Meal) {
    setEditing(m);
    setForm({
      name: m.name,
      type: m.type,
      time: m.time,
      calories: m.calories,
      protein: m.protein,
      carbs: m.carbs,
      fat: m.fat,
      notes: m.notes,
    });
    setOpen(true);
  }

  async function save() {
    if (!form.name.trim()) return notify("error", "La comida necesita un nombre.");
    setBusy(true);
    const payload = { ...form, calories: Number(form.calories), protein: Number(form.protein), carbs: Number(form.carbs), fat: Number(form.fat) };
    try {
      if (editing) {
        const res = await apiFetch<{ item: Meal }>(`/api/data/meals/${editing.id}`, { method: "PATCH", json: payload });
        setItems((l) => l.map((x) => (x.id === editing.id ? res.item : x)));
        notify("ok", "Comida actualizada.");
      } else {
        const res = await apiFetch<{ item: Meal }>("/api/data/meals", { method: "POST", json: payload });
        setItems((l) => [...l, res.item]);
        notify("ok", "Comida añadida al plan.");
      }
      setOpen(false);
      router.refresh();
    } catch (err) {
      notify("error", message(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(m: Meal) {
    const snapshot = items;
    setItems((l) => l.filter((x) => x.id !== m.id));
    try {
      await apiFetch(`/api/data/meals/${m.id}`, { method: "DELETE" });
      notify("ok", "Comida eliminada.");
      router.refresh();
    } catch (err) {
      setItems(snapshot);
      notify("error", message(err));
    }
  }

  const kcalPct = Math.min(100, Math.round((totals.kcal / targets.kcal) * 100));

  return (
    <div>
      {/* Banda de macros */}
      <section className="grain bg-ink text-paper">
        <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <span className="tnum text-[13px] text-verm">07 · PLAN DEL DÍA</span>
              <h1 className="mt-3 text-[clamp(1.9rem,6vw,3rem)]">Alimentación</h1>
              <p className="mt-2 max-w-lg text-paper/70">
                Reparto calculado sobre tu gasto de {targets.kcal} kcal y {targets.protein} g de proteína.
              </p>
            </div>
            <div className="flex gap-8">
              <div>
                <span className="label text-white/45">Consumido</span>
                <div className="tnum text-[34px] font-semibold leading-none">{totals.kcal}</div>
                <span className="tnum text-[13px] text-white/50">de {targets.kcal} kcal</span>
              </div>
              <div>
                <span className="label text-white/45">Restante</span>
                <div className="tnum text-[34px] font-semibold leading-none text-verm">
                  {targets.kcal - totals.kcal > 0 ? targets.kcal - totals.kcal : 0}
                </div>
                <span className="tnum text-[13px] text-white/50">kcal</span>
              </div>
            </div>
          </div>

          <div className="mt-7 h-2 w-full bg-white/15">
            <div className="h-full bg-verm transition-all duration-500" style={{ width: `${kcalPct}%` }} />
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            {([
              ["Proteína", totals.protein, targets.protein, "court"],
              ["Carbohidrato", totals.carbs, targets.carbs, "ochre"],
              ["Grasa", totals.fat, targets.fat, "verm"],
            ] as const).map(([label, val, max, tone]) => (
              <div key={label}>
                <div className="flex items-baseline justify-between">
                  <span className="label text-white/50">{label}</span>
                  <span className="tnum text-[15px]">
                    {Math.round(val)} / {max} g
                  </span>
                </div>
                <div className="mt-2">
                  <Meter value={val} max={max} tone={tone} height={6} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        <div className="rule-b flex flex-wrap items-end justify-between gap-4 pb-4">
          <div className="flex items-start gap-4">
            <span className="tnum mt-1.5 text-[13px] text-verm">01</span>
            <div>
              <h2 className="text-[clamp(1.4rem,4vw,2rem)]">Tus comidas</h2>
              <p className="mt-1.5 text-[15px] text-warm">Añade, edita o borra cualquier comida del día.</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => openNew()}>
              <Plus size={16} /> Nueva comida
            </Button>
          </div>
        </div>

        {toast ? (
          <div className="mt-4">
            <Toast kind={toast.kind}>{toast.text}</Toast>
          </div>
        ) : null}

        {items.length === 0 ? (
          <div className="mt-6">
            <Empty
              icon={<Pictogram name="respirar" className="h-20 w-20" width={8} />}
              title="El plan está vacío"
              text="Sin comidas registradas no podemos repartir tus macros. Empieza por el desayuno."
              action={<Button variant="verm" onClick={() => openNew("Desayuno")}>Añadir desayuno</Button>}
            />
          </div>
        ) : (
          <div className="mt-6 space-y-8">
            {grouped.map((g) => (
              <section key={g.type}>
                <div className="flex items-center justify-between border-b border-rule pb-2">
                  <div className="flex items-center gap-3">
                    <h3 className="text-[18px]">{g.type}</h3>
                    <Badge tone={(TYPE_TONE[g.type] as "verm") ?? "neutral"}>{g.type}</Badge>
                  </div>
                  <button onClick={() => openNew(g.type)} className="label text-verm hover:underline">
                    + añadir
                  </button>
                </div>
                <ul className="divide-y divide-rule">
                  {g.meals.map((m) => (
                    <motion.li
                      key={m.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className="flex flex-wrap items-center gap-4 bg-paper-2 px-3 py-4 hover:bg-paper"
                    >
                      <span className="tnum w-14 text-[13px] text-warm">{m.time || "--:--"}</span>
                      <div className="min-w-[180px] flex-1">
                        <h4 className="text-[16px]">{m.name}</h4>
                        {m.notes ? <p className="mt-0.5 text-[13.5px] text-warm">{m.notes}</p> : null}
                      </div>
                      <div className="tnum flex gap-4 text-[13px]">
                        <span className="font-semibold">{m.calories} kcal</span>
                        <span className="text-court">P {m.protein}</span>
                        <span className="text-ochre">C {m.carbs}</span>
                        <span className="text-verm">G {m.fat}</span>
                      </div>
                      <span className="flex gap-1">
                        <button onClick={() => openEdit(m)} aria-label="Editar" className="p-1.5 text-warm hover:text-ink">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => remove(m)} aria-label="Eliminar" className="p-1.5 text-warm hover:text-verm">
                          <Trash2 size={15} />
                        </button>
                      </span>
                    </motion.li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}

        <section className="mt-10 grid gap-4 sm:grid-cols-2">
          <div className="border border-rule bg-paper-2 p-5">
            <span className="label text-warm">Hidratación</span>
            <div className="tnum mt-2 text-[30px] font-semibold leading-none">
              {targets.waterL} <span className="text-[15px] text-warm">L</span>
            </div>
            <p className="mt-2 text-[14px] text-warm">
              Objetivo diario para {weightKg} kg. Bebe un vaso grande antes de cada comida y una botella durante el entreno.
            </p>
          </div>
          <div className="border border-rule bg-paper-2 p-5">
            <span className="label text-warm">Regla del plato</span>
            <p className="mt-2 text-[14.5px] text-warm">
              La mitad del plato en verdura, un cuarto de proteína y un cuarto de hidrato. Aceite de oliva virgen extra como
              grasa principal y azúcar solo en momentos puntuales.
            </p>
          </div>
        </section>
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-ink/60" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 0.8, 0.24, 1] }}
              className="relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden bg-paper"
            >
              <div className="flex items-center justify-between bg-ink px-5 py-4 text-paper">
                <h2 className="text-[19px]">{editing ? "Editar comida" : "Nueva comida"}</h2>
                <button onClick={() => setOpen(false)} aria-label="Cerrar" className="hover:text-verm">
                  <X size={22} />
                </button>
              </div>
              <div className="flex-1 space-y-4 overflow-y-auto p-5">
                <Field label="Nombre de la comida">
                  <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Pechuga de pollo con arroz" />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Momento">
                    <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                      {MEAL_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Hora">
                    <Input type="time" className="tnum" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
                  </Field>
                  <Field label="Calorías (kcal)">
                    <Input type="number" min={0} className="tnum" value={form.calories} onChange={(e) => setForm({ ...form, calories: Number(e.target.value) })} />
                  </Field>
                  <Field label="Proteína (g)">
                    <Input type="number" min={0} className="tnum" value={form.protein} onChange={(e) => setForm({ ...form, protein: Number(e.target.value) })} />
                  </Field>
                  <Field label="Carbohidrato (g)">
                    <Input type="number" min={0} className="tnum" value={form.carbs} onChange={(e) => setForm({ ...form, carbs: Number(e.target.value) })} />
                  </Field>
                  <Field label="Grasa (g)">
                    <Input type="number" min={0} className="tnum" value={form.fat} onChange={(e) => setForm({ ...form, fat: Number(e.target.value) })} />
                  </Field>
                </div>
                <Field label="Notas">
                  <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Preparado la noche anterior, sin salsas añadidas." />
                </Field>
              </div>
              <div className="flex justify-end gap-2 border-t border-rule bg-paper-2 px-5 py-4">
                <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>Cancelar</Button>
                <Button variant="verm" onClick={save} disabled={busy}>
                  {busy ? <Spinner className="h-4 w-4" /> : null}
                  {busy ? "Guardando…" : "Guardar"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
