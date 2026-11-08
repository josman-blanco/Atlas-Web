"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { apiFetch, message } from "@/lib/api";
import { ACTIVITIES, EQUIPMENT, GOALS, LEVELS } from "@/lib/fitness";
import { Button, Field, Input, Select, Toast, cx } from "@/components/ui";
import Pictogram from "@/components/Pictogram";

const SEXES = ["hombre", "mujer", "otro"];
const DIETS = ["omnivora", "vegetariana", "vegana", "pescovegetariana"];

const LEVEL_INFO: Record<string, { text: string; p: string }> = {
  principiante: { text: "Empiezas de cero o llevas poco tiempo. 3 sesiones de 25 min.", p: "sentadilla" },
  intermedio: { text: "Ya entrenas de forma regular. 4 sesiones de 35 min.", p: "zancada" },
  avanzado: { text: "Dominas la técnica y buscas rendimiento. 5 sesiones de 45 min.", p: "burpee" },
};

const GOAL_INFO: Record<string, { text: string; p: string }> = {
  "perder grasa": { text: "Déficit moderado y circuitos para quemar sin perder músculo.", p: "mountain" },
  "ganar músculo": { text: "Superávit controlado, empuje, tirón y pierna.", p: "press" },
  resistencia: { text: "Volumen cardiovascular y cuerpos completos.", p: "salto" },
  tonificar: { text: "Tonificación con sobrecarga ligera y core.", p: "curl" },
  "movilidad y salud": { text: "Movilidad, respiración y bienestar general.", p: "estirar" },
  tradicional: { text: "Clásico empuje / tirón / pierna. Sin vueltas.", p: "peso_muerto" },
};

const STEPS = [
  "Identidad",
  "Datos básicos",
  "Composición",
  "Medidas",
  "Nivel",
  "Objetivo",
  "Estilo de vida",
];

export default function RegistroWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    sex: "hombre",
    age: 30,
    heightCm: 172,
    weightKg: 75,
    waist: 85,
    hip: 95,
    arm: 33,
    thigh: 54,
    level: "principiante",
    goal: "tradicional",
    activity: "ligero",
    diet: "omnivora",
    location: "casa",
    equipment: ["peso corporal"] as string[],
  });

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const tg = useMemo(() => {
    const m = form.heightCm / 100;
    const bmi = form.weightKg / (m * m);
    return { bmi: Math.round(bmi * 10) / 10 };
  }, [form.heightCm, form.weightKg]);

  function validate(): string {
    if (step === 0) {
      if (form.name.trim().length < 2) return "Escribe tu nombre completo.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return "El correo no es válido.";
      if (form.password.length < 6) return "La contraseña debe tener 6 caracteres o más.";
    }
    if (step === 1) {
      if (form.age < 14 || form.age > 90) return "La edad debe estar entre 14 y 90 años.";
    }
    if (step === 2) {
      if (form.heightCm < 120 || form.heightCm > 230) return "La altura debe estar entre 120 y 230 cm.";
      if (form.weightKg < 35 || form.weightKg > 250) return "El peso debe estar entre 35 y 250 kg.";
    }
    return "";
  }

  function next() {
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setError("");
    if (step === STEPS.length - 1) void submit();
    else setStep((s) => s + 1);
  }

  async function submit() {
    setBusy(true);
    setError("");
    try {
      await apiFetch("/api/auth/register", {
        method: "POST",
        json: {
          ...form,
          measurements: {
            cintura: form.waist,
            cadera: form.hip,
            brazo: form.arm,
            muslo: form.thigh,
          },
        },
      });
      router.push("/app");
      router.refresh();
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  }

  const pct = Math.round(((step + 1) / STEPS.length) * 100);

  return (
    <div className="grid min-h-screen lg:grid-cols-[380px_1fr]">
      {/* Panel lateral: ficha impresa con progreso */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-ink p-8 text-paper lg:flex">
        <img
          src="/images/consejos.jpg"
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div className="relative">
          <Link href="/" className="font-display text-[20px]">ATLAS</Link>
          <div className="mt-14">
            <span className="label text-verm">Alta de ficha del atleta</span>
            <h1 className="mt-3 text-[2.5rem] leading-[0.9]">
              Tu plan
              <br />
              empieza aquí
            </h1>
          </div>
          <ol className="mt-10 space-y-2.5">
            {STEPS.map((s, i) => (
              <li key={s} className="flex items-center gap-3">
                <span
                  className={cx(
                    "tnum flex h-6 w-6 items-center justify-center border text-[11px]",
                    i < step
                      ? "border-court bg-court text-white"
                      : i === step
                        ? "border-verm bg-verm text-white"
                        : "border-white/30 text-white/40",
                  )}
                >
                  {i < step ? "✓" : String(i + 1).padStart(2, "0")}
                </span>
                <span className={cx("text-[14px]", i === step ? "text-paper" : "text-white/45")}>{s}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="relative">
          <div className="mb-2 flex items-end justify-between">
            <span className="label text-white/50">Progreso</span>
            <span className="tnum text-[22px] text-verm">{pct}%</span>
          </div>
          <div className="h-1.5 w-full bg-white/15">
            <div className="h-full bg-verm transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </aside>

      {/* Formulario */}
      <main className="flex flex-col px-5 py-8 sm:px-10 lg:px-16">
        <div className="flex items-center justify-between">
          <Link href="/" className="font-display text-[16px] lg:hidden">ATLAS</Link>
          <span className="tnum text-[13px] text-verm">
            {String(step + 1).padStart(2, "0")} / {String(STEPS.length).padStart(2, "0")}
          </span>
          <Link href="/login" className="label text-warm hover:text-ink">¿Ya tienes cuenta?</Link>
        </div>

        <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center py-8">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 0.8, 0.24, 1] }}
          >
            <h2 className="text-[clamp(1.75rem,5vw,2.5rem)]">{STEPS[step]}</h2>
            <div className="mt-1 h-1 w-16 bg-verm" />

            <div className="mt-8 space-y-5">
              {step === 0 && (
                <>
                  <Field label="Nombre completo">
                    <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Marcos Álvarez" autoComplete="name" />
                  </Field>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Correo electrónico">
                      <Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="tu@correo.com" autoComplete="email" />
                    </Field>
                    <Field label="Contraseña" hint="Mínimo 6 caracteres">
                      <Input type="password" value={form.password} onChange={(e) => set("password", e.target.value)} placeholder="••••••" autoComplete="new-password" />
                    </Field>
                  </div>
                </>
              )}

              {step === 1 && (
                <>
                  <div>
                    <span className="label text-warm">Sexo</span>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {SEXES.map((s) => (
                        <button
                          key={s}
                          onClick={() => set("sex", s)}
                          className={cx(
                            "h-12 border text-[14px] font-semibold capitalize transition-all",
                            form.sex === s ? "border-ink bg-ink text-paper" : "border-rule bg-paper-2 hover:border-ink",
                          )}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1.5 text-[12px] text-warm">Se usa para calcular tu gasto basal (fórmula Mifflin-St Jeor).</p>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Edad (años)">
                      <Input type="number" min={14} max={90} value={form.age} onChange={(e) => set("age", Number(e.target.value))} className="tnum" />
                    </Field>
                    <Field label="Altura (cm)">
                      <Input type="number" min={120} max={230} value={form.heightCm} onChange={(e) => set("heightCm", Number(e.target.value))} className="tnum" />
                    </Field>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <Field label="Peso actual (kg)" hint="Úsalo tal y como lo marcas en la báscula esta mañana.">
                    <Input type="number" step="0.1" min={35} max={250} value={form.weightKg} onChange={(e) => set("weightKg", Number(e.target.value))} className="tnum" />
                  </Field>
                  <div className="flex items-center justify-between border border-rule bg-paper-2 px-4 py-3">
                    <span className="label text-warm">IMC estimado</span>
                    <span className="tnum text-[20px] font-semibold">{tg.bmi}</span>
                  </div>
                  <p className="text-[13px] text-warm">
                    No es un número definitivo: con las medidas del siguiente paso afinamos la composición corporal.
                  </p>
                </>
              )}

              {step === 3 && (
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Cintura (cm)">
                    <Input type="number" step="0.5" value={form.waist} onChange={(e) => set("waist", Number(e.target.value))} className="tnum" />
                  </Field>
                  <Field label="Cadera (cm)">
                    <Input type="number" step="0.5" value={form.hip} onChange={(e) => set("hip", Number(e.target.value))} className="tnum" />
                  </Field>
                  <Field label="Brazo relajado (cm)">
                    <Input type="number" step="0.5" value={form.arm} onChange={(e) => set("arm", Number(e.target.value))} className="tnum" />
                  </Field>
                  <Field label="Muslo (cm)">
                    <Input type="number" step="0.5" value={form.thigh} onChange={(e) => set("thigh", Number(e.target.value))} className="tnum" />
                  </Field>
                  <p className="col-span-full text-[13px] text-warm">
                    Mide sobre la piel, sin apretar la cinta. Las actualizarás en tu check-in semanal.
                  </p>
                </div>
              )}

              {step === 4 && (
                <div className="grid gap-3 sm:grid-cols-3">
                  {LEVELS.map((l) => (
                    <button
                      key={l}
                      onClick={() => set("level", l)}
                      className={cx(
                        "flex flex-col items-start border p-4 text-left transition-all",
                        form.level === l ? "border-ink bg-ink text-paper" : "border-rule bg-paper-2 hover:border-ink",
                      )}
                    >
                      <Pictogram name={LEVEL_INFO[l].p} className={cx("h-14 w-14", form.level === l ? "text-verm" : "text-ink")} width={8.5} />
                      <span className="mt-4 text-[15px] font-bold uppercase tracking-wide">{l}</span>
                      <span className={cx("mt-1 text-[13px]", form.level === l ? "text-paper/70" : "text-warm")}>
                        {LEVEL_INFO[l].text}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {step === 5 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {GOALS.map((g) => (
                    <button
                      key={g}
                      onClick={() => set("goal", g)}
                      className={cx(
                        "flex items-center gap-4 border p-4 text-left transition-all",
                        form.goal === g ? "border-verm bg-verm text-white" : "border-rule bg-paper-2 hover:border-ink",
                      )}
                    >
                      <Pictogram name={GOAL_INFO[g].p} className={cx("h-12 w-12 shrink-0", form.goal === g ? "text-white" : "text-ink")} width={9} />
                      <span>
                        <span className="block text-[15px] font-bold uppercase tracking-wide">{g}</span>
                        <span className={cx("block text-[13px]", form.goal === g ? "text-white/80" : "text-warm")}>
                          {GOAL_INFO[g].text}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {step === 6 && (
                <>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Actividad fuera del entreno">
                      <Select value={form.activity} onChange={(e) => set("activity", e.target.value)}>
                        {ACTIVITIES.map((a) => (
                          <option key={a} value={a}>{a}</option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Preferencia alimentaria">
                      <Select value={form.diet} onChange={(e) => set("diet", e.target.value)}>
                        {DIETS.map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                  <div>
                    <span className="label text-warm">¿Dónde entrenas?</span>
                    <div className="mt-2 grid gap-2 sm:grid-cols-3">
                      {[
                        { v: "casa", l: "En casa", d: "Peso corporal, mancuernas y bandas" },
                        { v: "gimnasio", l: "En gimnasio", d: "Máquinas, poleas y barra" },
                        { v: "ambos", l: "Los dos sitios", d: "Plan mixto: gimnasio y casa" },
                      ].map((o) => (
                        <button
                          key={o.v}
                          onClick={() => set("location", o.v)}
                          className={cx(
                            "border p-4 text-left transition-all",
                            form.location === o.v
                              ? "border-verm bg-verm text-white"
                              : "border-rule bg-paper-2 hover:border-ink",
                          )}
                        >
                          <span className="block text-[15px] font-bold uppercase tracking-wide">{o.l}</span>
                          <span
                            className={cx(
                              "mt-1 block text-[13px]",
                              form.location === o.v ? "text-white/80" : "text-warm",
                            )}
                          >
                            {o.d}
                          </span>
                        </button>
                      ))}
                    </div>
                    <p className="mt-1.5 text-[12px] text-warm">
                      Define qué rutinas genera la app y qué ejercicios te mostramos primero.
                    </p>
                  </div>
                  <div>
                    <span className="label text-warm">Equipamiento disponible</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {EQUIPMENT.map((eq) => {
                        const on = form.equipment.includes(eq);
                        return (
                          <button
                            key={eq}
                            onClick={() =>
                              set("equipment", on ? form.equipment.filter((x) => x !== eq) : [...form.equipment, eq])
                            }
                            className={cx(
                              "border px-4 py-2.5 text-[14px] font-semibold capitalize transition-all",
                              on ? "border-ink bg-ink text-paper" : "border-rule bg-paper-2 text-warm hover:border-ink hover:text-ink",
                            )}
                          >
                            {on ? "✓ " : "+ "}{eq}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-2 text-[13px] text-warm">Solo peso corporal ya es suficiente para empezar.</p>
                  </div>
                </>
              )}
            </div>
          </motion.div>

          {error ? (
            <div className="mt-6">
              <Toast kind="error">{error}</Toast>
            </div>
          ) : null}
        </div>

        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-4 border-t border-rule pt-6">
          <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0 || busy}>
            ← Atrás
          </Button>
          <span className="label hidden text-warm sm:block">{STEPS[step]}</span>
          <Button variant="verm" size="lg" onClick={next} disabled={busy}>
            {busy ? "Creando tu plan…" : step === STEPS.length - 1 ? "Crear mi plan" : "Continuar →"}
          </Button>
        </div>
      </main>
    </div>
  );
}
