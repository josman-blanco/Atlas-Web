"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { apiFetch, message } from "@/lib/api";
import { formatDate, targets, weekStart } from "@/lib/fitness";
import { Badge, Button, Field, Input, Spinner, Textarea, Toast } from "@/components/ui";
import WeightChart from "@/components/WeightChart";
import Pictogram from "@/components/Pictogram";

type Checkin = {
  id: number;
  weekStart: string;
  weightKg: number | null;
  waist: number | null;
  hip: number | null;
  arm: number | null;
  thigh: number | null;
  energy: number;
  sleep: number;
  notes: string;
};

type Profile = {
  sex: string;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: string;
  goal: string;
  measurements: Record<string, number>;
};

function Scale({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <span className="label text-warm">{label}</span>
      <div className="mt-2 flex gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            onClick={() => onChange(n)}
            aria-label={`${label} ${n} de 5`}
            className={`tnum h-11 flex-1 border text-[14px] font-semibold transition-colors ${
              value === n ? "border-ink bg-ink text-paper" : "border-rule bg-paper-2 text-warm hover:border-ink hover:text-ink"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function ProgressClient({
  checkins,
  profile,
}: {
  checkins: Checkin[];
  profile: Profile;
}) {
  const router = useRouter();
  const current = weekStart();
  const last = checkins[0];

  const [form, setForm] = useState({
    weightKg: last?.weightKg ?? profile.weightKg,
    waist: last?.waist ?? profile.measurements.cintura ?? 90,
    hip: last?.hip ?? profile.measurements.cadera ?? 98,
    arm: last?.arm ?? profile.measurements.brazo ?? 34,
    thigh: last?.thigh ?? profile.measurements.muslo ?? 55,
    energy: last?.energy ?? 3,
    sleep: last?.sleep ?? 3,
    notes: "",
  });
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [done, setDone] = useState(checkins.some((c) => c.weekStart === current));

  async function submit() {
    setBusy(true);
    try {
      await apiFetch("/api/data/checkins", {
        method: "POST",
        json: {
          weekStart: current,
          ...form,
          weightKg: Number(form.weightKg),
          waist: Number(form.waist),
          hip: Number(form.hip),
          arm: Number(form.arm),
          thigh: Number(form.thigh),
        },
      });
      setDone(true);
      setToast({ kind: "ok", text: "Check-in guardado. Tu plan se ha recalibrado con los nuevos datos." });
      router.refresh();
    } catch (err) {
      setToast({ kind: "error", text: message(err) });
    } finally {
      setBusy(false);
      setTimeout(() => setToast(null), 5000);
    }
  }

  const nextTargets = targets(
    profile.sex,
    Number(form.weightKg) || profile.weightKg,
    profile.heightCm,
    profile.age,
    profile.activity,
    profile.goal,
  );

  const series = [...checkins]
    .filter((c) => c.weightKg)
    .reverse()
    .map((c) => ({ date: c.weekStart, weight: c.weightKg as number }));

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      <div className="rule-b flex flex-wrap items-end justify-between gap-4 pb-4">
        <div className="flex items-start gap-4">
          <span className="tnum mt-1.5 text-[13px] text-verm">08</span>
          <div>
            <h1 className="text-[clamp(1.75rem,5vw,2.75rem)]">Progreso semanal</h1>
            <p className="mt-2 max-w-xl text-[15px] text-warm">
              Cada lunes entra tus nuevas medidas. Con eso recalibramos calorías, macros y volumen de la semana siguiente.
            </p>
          </div>
        </div>
        <Badge tone={done ? "court" : "verm"}>{done ? "Semana registrada" : "Check-in pendiente"}</Badge>
      </div>

      {toast ? (
        <div className="mt-4">
          <Toast kind={toast.kind}>{toast.text}</Toast>
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        {/* Formulario del check-in */}
        <section className="border border-rule bg-paper-2">
          <div className="flex items-center justify-between bg-ink px-5 py-3.5 text-paper">
            <span className="label text-verm">Check-in · semana del {formatDate(current)}</span>
            <Pictogram name="estirar" className="h-8 w-8 text-paper" width={9} />
          </div>
          <div className="space-y-5 p-5">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <Field label="Peso (kg)">
                <Input type="number" step="0.1" className="tnum" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: Number(e.target.value) })} />
              </Field>
              <Field label="Cintura (cm)">
                <Input type="number" step="0.5" className="tnum" value={form.waist} onChange={(e) => setForm({ ...form, waist: Number(e.target.value) })} />
              </Field>
              <Field label="Cadera (cm)">
                <Input type="number" step="0.5" className="tnum" value={form.hip} onChange={(e) => setForm({ ...form, hip: Number(e.target.value) })} />
              </Field>
              <Field label="Brazo (cm)">
                <Input type="number" step="0.5" className="tnum" value={form.arm} onChange={(e) => setForm({ ...form, arm: Number(e.target.value) })} />
              </Field>
              <Field label="Muslo (cm)">
                <Input type="number" step="0.5" className="tnum" value={form.thigh} onChange={(e) => setForm({ ...form, thigh: Number(e.target.value) })} />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Scale label="Energía" value={form.energy} onChange={(v) => setForm({ ...form, energy: v })} />
              <Scale label="Sueño" value={form.sleep} onChange={(v) => setForm({ ...form, sleep: v })} />
            </div>

            <Field label="Notas de la semana" hint="¿Cómo te has sentido? ¿Molestias? ¿Qué ha funcionado?">
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Buen ritmo, la plancha ya se me hace fácil…" />
            </Field>

            <div className="border border-rule bg-paper p-4">
              <span className="label text-warm">Con estos datos, tu nueva propuesta es</span>
              <div className="tnum mt-2 flex flex-wrap gap-x-6 gap-y-1 text-[15px]">
                <span><strong>{nextTargets.kcal}</strong> kcal/día</span>
                <span className="text-court"><strong>{nextTargets.protein}</strong> g proteína</span>
                <span className="text-ochre"><strong>{nextTargets.carbs}</strong> g carbohidrato</span>
                <span className="text-verm"><strong>{nextTargets.fat}</strong> g grasa</span>
              </div>
            </div>

            <Button variant="verm" size="lg" className="w-full" onClick={submit} disabled={busy}>
              {busy ? <Spinner className="h-4 w-4" /> : null}
              {busy ? "Guardando…" : done ? "Actualizar check-in" : "Registrar check-in de la semana"}
            </Button>
          </div>
        </section>

        {/* Histórico + gráfica */}
        <div className="space-y-6">
          <section className="border border-rule bg-paper-2 p-5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[20px]">Curva de peso</h2>
              <span className="label text-warm">{series.length} semanas</span>
            </div>
            <div className="mt-4">
              <WeightChart data={series} />
            </div>
          </section>

          <section>
            <div className="rule-b flex items-baseline gap-3 pb-2">
              <span className="tnum text-[13px] text-verm">01</span>
              <h2 className="text-[18px]">Historial de check-ins</h2>
            </div>

            {checkins.length === 0 ? (
              <div className="mt-4 border border-dashed border-rule bg-paper-2 p-8 text-center">
                <Pictogram name="respirar" className="mx-auto h-16 w-16 text-warm" width={9} />
                <h3 className="mt-4 text-[17px]">Sin registros todavía</h3>
                <p className="mt-1.5 text-[14.5px] text-warm">Tu primer check-in aparecerá aquí junto a la evolución.</p>
              </div>
            ) : (
              <ul className="mt-3 divide-y divide-rule border-y border-rule">
                {checkins.map((c, i) => {
                  const prev = checkins[i + 1];
                  const dW = prev && c.weightKg && prev.weightKg ? c.weightKg - prev.weightKg : null;
                  const dWc = prev && c.waist && prev.waist ? c.waist - prev.waist : null;
                  return (
                    <motion.li
                      key={c.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, delay: Math.min(i * 0.03, 0.2) }}
                      className="flex flex-wrap items-center gap-4 bg-paper-2 px-3 py-3.5"
                    >
                      <div className="w-[110px]">
                        <span className="tnum text-[13px] font-semibold">{formatDate(c.weekStart)}</span>
                        <div className="mt-1 flex gap-1">
                          {"★★★★★".split("").map((s, k) => (
                            <span key={k} className={k < c.energy ? "text-ochre" : "text-rule"}>{s}</span>
                          ))}
                        </div>
                      </div>
                      <div className="tnum flex gap-5 text-[14px]">
                        <span>
                          {c.weightKg?.toFixed(1)} kg{" "}
                          {dW !== null ? (
                            <span style={{ color: dW <= 0 ? "#2E5E4E" : "#E1462B" }}>
                              {dW > 0 ? "+" : ""}{dW.toFixed(1)}
                            </span>
                          ) : null}
                        </span>
                        <span className="text-warm">
                          {c.waist} cm{" "}
                          {dWc !== null ? (
                            <span style={{ color: dWc <= 0 ? "#2E5E4E" : "#E1462B" }}>
                              {dWc > 0 ? "+" : ""}{dWc.toFixed(1)}
                            </span>
                          ) : null}
                        </span>
                      </div>
                      {c.notes ? (
                        <p className="w-full truncate text-[13.5px] italic text-warm sm:w-auto sm:flex-1">“{c.notes}”</p>
                      ) : null}
                    </motion.li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
