"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { apiFetch, message } from "@/lib/api";
import { LEVELS } from "@/lib/fitness";
import { Badge, Button, Empty, Field, Input, Select, Spinner, Textarea, Toast, cx } from "@/components/ui";
import Pictogram, { PICTOGRAM_KEYS } from "@/components/Pictogram";

type Ex = {
  id: number;
  name: string;
  muscle: string;
  level: string;
  equipment: string;
  location: string;
  pictogram: string;
  description: string;
  kcalMin: number;
  custom: boolean;
};

const MUSCLES = ["pecho", "espalda", "pierna", "glúteo", "core", "hombro", "bíceps", "tríceps", "cardio", "movilidad", "Cuerpo completo"];
const EQUIPMENT = ["peso corporal", "mancuernas", "barra", "banda elástica", "silla", "máquina", "polea"];
const LOCATIONS = [
  { value: "", label: "Casa y gimnasio" },
  { value: "casa", label: "Solo casa" },
  { value: "gimnasio", label: "Solo gimnasio" },
];

const blank = {
  name: "",
  muscle: "Cuerpo completo",
  level: "principiante",
  equipment: "peso corporal",
  pictogram: "sentadilla",
  description: "",
  kcalMin: 6,
};

export default function ExercisesClient({ initial, canEdit }: { initial: Ex[]; canEdit: boolean }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [q, setQ] = useState("");
  const [muscle, setMuscle] = useState("");
  const [level, setLevel] = useState("");
  const [eq, setEq] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Ex | null>(null);
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const notify = (kind: "ok" | "error", text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 3000);
  };

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter(
      (e) =>
        (!needle || e.name.toLowerCase().includes(needle) || e.muscle.includes(needle)) &&
        (!muscle || e.muscle === muscle) &&
        (!level || e.level === level) &&
        (!eq || e.equipment === eq),
    );
  }, [items, q, muscle, level, eq]);

  function openNew() {
    setEditing(null);
    setForm(blank);
    setOpen(true);
  }

  function openEdit(e: Ex) {
    setEditing(e);
    setForm({
      name: e.name,
      muscle: e.muscle,
      level: e.level,
      equipment: e.equipment,
      pictogram: e.pictogram,
      description: e.description,
      kcalMin: e.kcalMin,
    });
    setOpen(true);
  }

  async function save() {
    if (!form.name.trim()) return notify("error", "El ejercicio necesita un nombre.");
    setBusy(true);
    try {
      if (editing) {
        const res = await apiFetch<{ item: Ex }>(`/api/data/exercises/${editing.id}`, { method: "PATCH", json: form });
        setItems((l) => l.map((x) => (x.id === editing.id ? res.item : x)));
        notify("ok", "Ejercicio actualizado.");
      } else {
        const res = await apiFetch<{ item: Ex }>("/api/data/exercises", { method: "POST", json: form });
        setItems((l) => [...l, res.item]);
        notify("ok", "Ejercicio añadido a tu biblioteca.");
      }
      setOpen(false);
      router.refresh();
    } catch (err) {
      notify("error", message(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(e: Ex) {
    const snapshot = items;
    setItems((l) => l.filter((x) => x.id !== e.id));
    try {
      await apiFetch(`/api/data/exercises/${e.id}`, { method: "DELETE" });
      notify("ok", `“${e.name}” eliminado.`);
      router.refresh();
    } catch (err) {
      setItems(snapshot);
      notify("error", message(err));
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      <div className="rule-b flex flex-wrap items-end justify-between gap-4 pb-4">
        <div className="flex items-start gap-4">
          <span className="tnum mt-1.5 text-[13px] text-verm">03</span>
          <div>
            <h1 className="text-[clamp(1.75rem,5vw,2.75rem)]">Biblioteca de ejercicios</h1>
            <p className="mt-2 max-w-xl text-[15px] text-warm">
              Catálogo completo con pictograma, grupo muscular y material. Añade los tuyos para usarlos en cualquier rutina.
            </p>
          </div>
        </div>
        {canEdit ? (
          <Button variant="verm" onClick={openNew}>
            <Plus size={16} /> Nuevo ejercicio
          </Button>
        ) : null}
      </div>

      {toast ? (
        <div className="mt-4">
          <Toast kind={toast.kind}>{toast.text}</Toast>
        </div>
      ) : null}

      {/* Filtros */}
      <div className="mt-6 grid gap-3 border border-rule bg-paper-2 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-warm" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar ejercicio…" className="pl-9" />
        </div>
        <Select value={muscle} onChange={(e) => setMuscle(e.target.value)}>
          <option value="">Todos los grupos</option>
          {MUSCLES.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </Select>
        <Select value={level} onChange={(e) => setLevel(e.target.value)}>
          <option value="">Todos los niveles</option>
          {LEVELS.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </Select>
        <Select value={eq} onChange={(e) => setEq(e.target.value)}>
          <option value="">Todo el material</option>
          {EQUIPMENT.map((x) => (
            <option key={x} value={x}>{x}</option>
          ))}
        </Select>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <span className="label text-warm">
          <span className="tnum">{filtered.length}</span> de <span className="tnum">{items.length}</span> ejercicios
        </span>
        {(q || muscle || level || eq) && (
          <button
            onClick={() => { setQ(""); setMuscle(""); setLevel(""); setEq(""); }}
            className="label text-verm hover:underline"
          >
            Limpiar filtros
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6">
          <Empty
            icon={<Pictogram name="peso_muerto" className="h-20 w-20" width={8} />}
            title="Nada por aquí"
            text="No hay ejercicios que coincidan con esos filtros. Prueba a limpiarlos o crea un ejercicio propio."
            action={canEdit ? <Button variant="verm" onClick={openNew}>Crear ejercicio</Button> : undefined}
          />
        </div>
      ) : (
        <div className="mt-5 grid gap-px bg-rule sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((e, i) => (
            <motion.article
              key={e.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: Math.min(i * 0.02, 0.2) }}
              className="group flex gap-4 bg-paper-2 p-4"
            >
              <div className="flex h-24 w-24 shrink-0 items-center justify-center border border-rule bg-paper transition-colors group-hover:border-ink">
                <Pictogram name={e.pictogram} className="h-16 w-16" width={9} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-[16px] leading-tight">{e.name}</h2>
                  {e.custom ? (
                    <span className="flex shrink-0 gap-1">
                      <button onClick={() => openEdit(e)} aria-label="Editar" className="p-1 text-warm hover:text-ink">
                        <Pencil size={14} />
                      </button>
                      <button onClick={() => remove(e)} aria-label="Eliminar" className="p-1 text-warm hover:text-verm">
                        <Trash2 size={14} />
                      </button>
                    </span>
                  ) : null}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge tone="ink">{e.muscle}</Badge>
                  <Badge tone="neutral">{e.level}</Badge>
                  <Badge tone="neutral">{e.equipment}</Badge>
                  <Badge tone={e.location === "gimnasio" ? "ochre" : e.location === "casa" ? "verm" : "court"}>
                    {LOCATIONS.find((l) => l.value === e.location)?.label ?? "Casa y gimnasio"}
                  </Badge>
                </div>
                <p className="mt-2 line-clamp-3 text-[13.5px] text-warm">{e.description || "Sin descripción."}</p>
                <span className="tnum mt-1.5 block text-[12px] text-court">~{e.kcalMin} kcal/min</span>
              </div>
            </motion.article>
          ))}
        </div>
      )}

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
                <h2 className="text-[19px]">{editing ? "Editar ejercicio" : "Nuevo ejercicio"}</h2>
                <button onClick={() => setOpen(false)} aria-label="Cerrar" className="hover:text-verm">
                  <X size={22} />
                </button>
              </div>
              <div className="flex-1 space-y-4 overflow-y-auto p-5">
                <Field label="Nombre">
                  <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Sentadilla con pausa" />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Grupo muscular">
                    <Select value={form.muscle} onChange={(e) => setForm({ ...form, muscle: e.target.value })}>
                      {MUSCLES.map((m) => (
                        <option key={m} value={m}>{m}</option>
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
                  <Field label="Material">
                    <Select value={form.equipment} onChange={(e) => setForm({ ...form, equipment: e.target.value })}>
                      {EQUIPMENT.map((x) => (
                        <option key={x} value={x}>{x}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="kcal por minuto">
                    <Input type="number" min={1} max={20} className="tnum" value={form.kcalMin} onChange={(e) => setForm({ ...form, kcalMin: Number(e.target.value) })} />
                  </Field>
                </div>
                <Field label="Pictograma">
                  <div className="flex flex-wrap gap-2">
                    {PICTOGRAM_KEYS.map((k) => (
                      <button
                        key={k}
                        onClick={() => setForm({ ...form, pictogram: k })}
                        aria-label={k}
                        className={cx(
                          "flex h-12 w-12 items-center justify-center border transition-colors",
                          form.pictogram === k ? "border-verm bg-verm-soft" : "border-rule hover:border-ink",
                        )}
                      >
                        <Pictogram name={k} className="h-9 w-9" width={9.5} />
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="Técnica / descripción">
                  <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe el movimiento en una o dos frases." />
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
