"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { apiFetch, message } from "@/lib/api";
import { DAYS, GOALS, LEVELS } from "@/lib/fitness";
import { Badge, Button, Empty, Field, Input, Select, Spinner, Textarea, Toast, cx } from "@/components/ui";
import Pictogram from "@/components/Pictogram";

type ExInRoutine = { id?: number; name: string; sets: number; reps: string; rest: number; pictogram?: string };
type Routine = {
  id: number;
  name: string;
  day: string;
  level: string;
  goal: string;
  focus: string;
  location: string;
  durationMin: number;
  note: string;
  exercises: ExInRoutine[];
};
type CatalogEx = { id: number; name: string; muscle: string; level: string; equipment: string; pictogram: string };

const FOCUSES = [
  "Cuerpo completo",
  "Empuje",
  "Tirón",
  "Pierna",
  "Core",
  "Tren superior",
  "Cardio",
  "Circuito",
  "Movilidad guiada",
  "Respiración",
];

const emptyForm = {
  name: "",
  day: "Lunes",
  level: "principiante",
  goal: "tradicional",
  focus: "Cuerpo completo",
  durationMin: 30,
  note: "",
  exercises: [] as ExInRoutine[],
};

export default function RoutinesClient({
  initial,
  catalog,
  userLevel,
  userGoal,
  defaultLocation = "casa",
}: {
  initial: Routine[];
  catalog: CatalogEx[];
  userLevel: string;
  userGoal: string;
  defaultLocation?: string;
}) {
  const router = useRouter();
  const [items, setItems] = useState<Routine[]>(initial);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Routine | null>(null);
  const [form, setForm] = useState({
    ...emptyForm,
    level: userLevel,
    goal: userGoal,
    location: defaultLocation,
  });
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);

  const notify = (kind: "ok" | "error", text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 3200);
  };

  const sorted = useMemo(() => {
    return [...items].sort((a, b) => DAYS.indexOf(a.day as (typeof DAYS)[number]) - DAYS.indexOf(b.day as (typeof DAYS)[number]));
  }, [items]);

  function openNew() {
    setEditing(null);
    setForm({
      ...emptyForm,
      level: userLevel,
      goal: userGoal,
      location: defaultLocation,
    });
    setPick("");
    setOpen(true);
  }

  function openEdit(r: Routine) {
    setEditing(r);
    setForm({
      name: r.name,
      day: r.day,
      level: r.level,
      goal: r.goal,
      focus: r.focus,
      location: r.location ?? defaultLocation,
      durationMin: r.durationMin,
      note: r.note,
      exercises: r.exercises ?? [],
    });
    setPick("");
    setOpen(true);
  }

  function addExercise() {
    const ex = catalog.find((c) => c.id === Number(pick));
    if (!ex) return;
    setForm((f) => ({
      ...f,
      exercises: [
        ...f.exercises,
        { id: ex.id, name: ex.name, sets: 3, reps: "12", rest: 60, pictogram: ex.pictogram },
      ],
    }));
    setPick("");
  }

  function patchEx(i: number, patch: Partial<ExInRoutine>) {
    setForm((f) => ({
      ...f,
      exercises: f.exercises.map((e, idx) => (idx === i ? { ...e, ...patch } : e)),
    }));
  }

  async function save() {
    if (!form.name.trim()) return notify("error", "La rutina necesita un nombre.");
    if (!form.exercises.length) return notify("error", "Añade al menos un ejercicio.");
    setBusy(true);
    const payload = { ...form, durationMin: Number(form.durationMin) };
    try {
      if (editing) {
        const res = await apiFetch<{ item: Routine }>(`/api/data/routines/${editing.id}`, {
          method: "PATCH",
          json: payload,
        });
        setItems((list) => list.map((r) => (r.id === editing.id ? res.item : r)));
        notify("ok", "Rutina actualizada.");
      } else {
        const res = await apiFetch<{ item: Routine }>("/api/data/routines", { method: "POST", json: payload });
        setItems((list) => [...list, res.item]);
        notify("ok", "Rutina creada.");
      }
      setOpen(false);
      router.refresh();
    } catch (err) {
      notify("error", message(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(r: Routine) {
    setConfirmId(r.id);
    // Optimista: se retira al instante y se restaura si falla.
    const snapshot = items;
    setItems((list) => list.filter((x) => x.id !== r.id));
    try {
      await apiFetch(`/api/data/routines/${r.id}`, { method: "DELETE" });
      notify("ok", `“${r.name}” eliminada.`);
      router.refresh();
    } catch (err) {
      setItems(snapshot);
      notify("error", message(err));
    } finally {
      setConfirmId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      <div className="rule-b flex flex-wrap items-end justify-between gap-4 pb-4">
        <div className="flex items-start gap-4">
          <span className="tnum mt-1.5 text-[13px] text-verm">02</span>
          <div>
            <h1 className="text-[clamp(1.75rem,5vw,2.75rem)]">Tus rutinas</h1>
            <p className="mt-2 max-w-xl text-[15px] text-warm">
              Bloques de la semana. Edita cualquier día, cambia ejercicios o crea una rutina nueva desde cero.
            </p>
          </div>
        </div>
        <Button variant="verm" onClick={openNew}>
          <Plus size={16} /> Nueva rutina
        </Button>
      </div>

      {toast ? (
        <div className="mt-4">
          <Toast kind={toast.kind}>{toast.text}</Toast>
        </div>
      ) : null}

      {items.length === 0 ? (
        <div className="mt-8">
          <Empty
            icon={<Pictogram name="zancada" className="h-20 w-20" width={8} />}
            title="Aún no tienes rutinas"
            text="Crea tu primer bloque de la semana o deja que el plan generado en tu alta siga en pie. Puedes combinar días de empuje, tirón y pierna."
            action={
              <Button variant="verm" onClick={openNew}>
                <Plus size={16} /> Crear la primera rutina
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {sorted.map((r, i) => (
            <motion.article
              key={r.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: Math.min(i * 0.04, 0.24) }}
              className="group flex flex-col border border-rule bg-paper-2 transition-colors hover:border-ink"
            >
              <div className="rule-b flex items-center justify-between px-4 py-2.5">
                <div className="flex items-center gap-3">
                  <span className="tnum text-[12px] text-verm">{String(i + 1).padStart(2, "0")}</span>
                  <span className="label text-warm">{r.day}</span>
                  <span
                    className={`label border px-1.5 py-[3px] leading-none ${
                      r.location === "gimnasio"
                        ? "border-ochre text-ink"
                        : "border-court text-court"
                    }`}
                  >
                    {r.location === "gimnasio" ? "Gimnasio" : "Casa"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="neutral">{r.level}</Badge>
                  <button
                    onClick={() => openEdit(r)}
                    aria-label={`Editar ${r.name}`}
                    className="p-1.5 text-warm transition-colors hover:text-ink"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => remove(r)}
                    aria-label={`Eliminar ${r.name}`}
                    disabled={confirmId === r.id}
                    className="p-1.5 text-warm transition-colors hover:text-verm disabled:opacity-40"
                  >
                    {confirmId === r.id ? <Spinner className="h-4 w-4" /> : <Trash2 size={15} />}
                  </button>
                </div>
              </div>

              <Link href={`/app/rutinas/${r.id}`} className="flex flex-1 flex-col p-4">
                <div className="flex items-start gap-4">
                  <Pictogram
                    name={r.exercises[0]?.pictogram ?? "sentadilla"}
                    className="h-16 w-16 shrink-0 text-ink transition-colors group-hover:text-verm"
                    width={8.5}
                  />
                  <div className="min-w-0">
                    <h2 className="text-[19px] leading-tight">{r.name}</h2>
                    <p className="mt-1 text-[14px] text-warm">
                      {r.focus} · <span className="tnum">{r.durationMin} min</span> ·{" "}
                      <span className="tnum">{r.exercises.length} ejercicios</span>
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {r.exercises.slice(0, 4).map((e, idx) => (
                    <span key={`${e.name}-${idx}`} className="border border-rule px-2 py-1 text-[12.5px] text-ink/80">
                      {e.name}
                      <span className="tnum ml-1.5 text-warm">{e.sets}×{e.reps}</span>
                    </span>
                  ))}
                  {r.exercises.length > 4 ? (
                    <span className="tnum px-2 py-1 text-[12.5px] text-warm">+{r.exercises.length - 4}</span>
                  ) : null}
                </div>
              </Link>
            </motion.article>
          ))}
        </div>
      )}

      {/* Modal de alta/edición */}
      <AnimatePresence>
        {open ? (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-ink/60" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 0.8, 0.24, 1] }}
              className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden bg-paper shadow-2xl sm:max-h-[88vh]"
            >
              <div className="flex items-center justify-between bg-ink px-5 py-4 text-paper">
                <div className="flex items-baseline gap-3">
                  <span className="tnum text-[12px] text-verm">{editing ? "EDITAR" : "NUEVA"}</span>
                  <h2 className="text-[20px]">{editing ? editing.name : "Rutina"}</h2>
                </div>
                <button onClick={() => setOpen(false)} aria-label="Cerrar" className="text-paper hover:text-verm">
                  <X size={22} />
                </button>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto p-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Nombre de la rutina" className="sm:col-span-2">
                    <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Empuje · Lunes" />
                  </Field>
                  <Field label="Día">
                    <Select value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })}>
                      {DAYS.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Enfoque">
                    <Select value={form.focus} onChange={(e) => setForm({ ...form, focus: e.target.value })}>
                      {FOCUSES.map((f) => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Nivel">
                    <Select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
                      {LEVELS.map((l) => (
                        <option key={l} value={l}>{l}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Objetivo">
                    <Select value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })}>
                      {GOALS.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Duración (min)">
                    <Input type="number" min={5} max={180} className="tnum" value={form.durationMin} onChange={(e) => setForm({ ...form, durationMin: Number(e.target.value) })} />
                  </Field>
                  <Field label="Nota del entrenador">
                    <Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Deja el pecho a 2 cm del suelo" />
                  </Field>
                </div>

                <div className="rule-t pt-4">
                  <div className="flex flex-wrap items-end gap-3">
                    <Field label="Añadir ejercicio" className="min-w-[220px] flex-1">
                      <Select value={pick} onChange={(e) => setPick(e.target.value)}>
                        <option value="">— Elige un ejercicio —</option>
                        {catalog.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} · {c.muscle}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Button variant="outline" onClick={addExercise} disabled={!pick}>
                      <Plus size={15} /> Añadir
                    </Button>
                  </div>

                  {form.exercises.length === 0 ? (
                    <p className="mt-4 border border-dashed border-rule p-4 text-center text-[14px] text-warm">
                      Sin ejercicios todavía. Añade al menos uno para poder guardar.
                    </p>
                  ) : (
                    <ul className="mt-4 divide-y divide-rule border border-rule">
                      {form.exercises.map((e, i) => (
                        <li key={`${e.name}-${i}`} className="flex flex-wrap items-center gap-3 bg-paper-2 px-3 py-2.5">
                          <span className="tnum text-[12px] text-verm">{String(i + 1).padStart(2, "0")}</span>
                          <Pictogram name={e.pictogram ?? "sentadilla"} className="h-9 w-9 shrink-0" width={9} />
                          <span className="min-w-[140px] flex-1 text-[14px] font-medium">{e.name}</span>
                          <label className="flex items-center gap-1.5">
                            <span className="label text-warm">series</span>
                            <Input type="number" min={1} max={10} className="tnum h-9 w-16 px-2" value={e.sets} onChange={(ev) => patchEx(i, { sets: Number(ev.target.value) })} />
                          </label>
                          <label className="flex items-center gap-1.5">
                            <span className="label text-warm">reps</span>
                            <Input className="tnum h-9 w-20 px-2" value={e.reps} onChange={(ev) => patchEx(i, { reps: ev.target.value })} />
                          </label>
                          <label className="flex items-center gap-1.5">
                            <span className="label text-warm">desc.</span>
                            <Input type="number" min={0} max={300} step={5} className="tnum h-9 w-16 px-2" value={e.rest} onChange={(ev) => patchEx(i, { rest: Number(ev.target.value) })} />
                          </label>
                          <button
                            onClick={() => setForm((f) => ({ ...f, exercises: f.exercises.filter((_, idx) => idx !== i) }))}
                            aria-label={`Quitar ${e.name}`}
                            className="p-1.5 text-warm hover:text-verm"
                          >
                            <Trash2 size={15} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-rule bg-paper-2 px-5 py-4">
                <span className="label text-warm">
                  {form.exercises.length} ej · <span className="tnum">{form.durationMin} min</span>
                </span>
                <div className="flex gap-2">
                  <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>Cancelar</Button>
                  <Button variant="verm" onClick={save} disabled={busy}>
                    {busy ? <Spinner className="h-4 w-4" /> : null}
                    {busy ? "Guardando…" : editing ? "Guardar cambios" : "Crear rutina"}
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
