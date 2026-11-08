"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Pause, Play, SkipForward, Volume2, VolumeX, X } from "lucide-react";
import { apiFetch, message } from "@/lib/api";
import { sfx, setSoundEnabled } from "@/lib/sound";
import { Badge, Button, Empty, Spinner, cx } from "@/components/ui";
import Pictogram from "@/components/Pictogram";

type ExIn = { id?: number; name: string; sets: number; reps: string; rest: number; pictogram?: string };
type Routine = {
  id: number;
  name: string;
  day: string;
  focus: string;
  location: string;
  durationMin: number;
  exercises: ExIn[];
};

type Step = { exercise: ExIn; index: number };

const R = 132;
const CIRC = 2 * Math.PI * R;

export default function WorkoutPlayer() {
  const [routines, setRoutines] = useState<Routine[] | null>(null);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [phase, setPhase] = useState<"idle" | "work" | "rest" | "paused" | "done">("idle");
  const [stepIdx, setStepIdx] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [restTotal, setRestTotal] = useState(45);
  const [elapsed, setElapsed] = useState(0);
  const [sound, setSound] = useState(true);
  const [saving, setSaving] = useState(false);
  const startedRef = useRef(false);

  const load = useCallback(async () => {
    try {
      const [planRes, listRes] = await Promise.all([
        apiFetch<{ plan: { todayRoutine: Routine | null } }>("/api/plan"),
        apiFetch<{ items: Routine[] }>("/api/data/routines"),
      ]);
      const list = listRes.items ?? [];
      setRoutines(list);
      setSelectedId(planRes.plan.todayRoutine?.id ?? list[0]?.id ?? null);
    } catch (err) {
      setError(message(err));
    }
  }, []);

  useEffect(() => {
    const stored = window.localStorage.getItem("atlas_sound");
    if (stored !== null) setSound(stored === "1");
    void load();
  }, [load]);

  const routine = useMemo(() => routines?.find((r) => r.id === selectedId) ?? null, [routines, selectedId]);

  const steps = useMemo<Step[]>(() => {
    if (!routine) return [];
    return routine.exercises.flatMap((e, ei) =>
      Array.from({ length: Math.max(1, e.sets) }).map((_, si) => ({ exercise: e, index: ei * 10 + si })),
    );
  }, [routine]);

  const current = steps[stepIdx];
  const nextStep = steps[stepIdx + 1];
  const progress = steps.length ? (phase === "done" ? 1 : stepIdx / steps.length) : 0;

  // Cronómetro global de la sesión.
  useEffect(() => {
    if (phase !== "work" && phase !== "rest") return;
    const id = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  // Cuenta atrás del descanso.
  useEffect(() => {
    if (phase !== "rest") return;
    const id = window.setInterval(() => {
      setRemaining((r) => Math.max(0, r - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  // Pitido en los últimos 3 segundos (fuera del updater, para no repetir en StrictMode).
  useEffect(() => {
    if (phase === "rest" && remaining > 0 && remaining <= 3) sfx.tick();
  }, [phase, remaining]);

  const goToNext = useCallback(() => {
    if (stepIdx + 1 >= steps.length) {
      void finish();
      return;
    }
    setStepIdx((i) => i + 1);
    setPhase("work");
    sfx.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIdx, steps.length]);

  useEffect(() => {
    if (phase === "rest" && remaining === 0) goToNext();
  }, [phase, remaining, goToNext]);

  function begin() {
    if (!steps.length) return;
    startedRef.current = true;
    setStepIdx(0);
    setElapsed(0);
    setPhase("work");
    sfx.start();
  }

  function completeSet() {
    if (!current) return;
    sfx.rep();
    if (stepIdx + 1 >= steps.length) {
      void finish();
      return;
    }
    const rest = Math.max(10, current.exercise.rest || 45);
    setRestTotal(rest);
    setRemaining(rest);
    setPhase("rest");
    sfx.rest();
  }

  async function finish() {
    if (!routine || saving) return;
    setSaving(true);
    setPhase("done");
    sfx.complete();
    const minutes = Math.max(1, Math.round(elapsed / 60));
    try {
      await apiFetch("/api/plan", {
        method: "POST",
        json: {
          routineId: routine.id,
          name: routine.name,
          duration: minutes,
          kcal: Math.round(minutes * 8.5),
          exercises: routine.exercises.map((e) => ({ name: e.name, sets: e.sets, reps: e.reps })),
        },
      });
    } catch {
      /* la sesión queda registrada igual al reintentar */
    } finally {
      setSaving(false);
    }
  }

  function toggleSound() {
    const next = !sound;
    setSound(next);
    setSoundEnabled(next);
    window.localStorage.setItem("atlas_sound", next ? "1" : "0");
    if (next) sfx.soft();
  }

  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  /* ---------- CARGA ---------- */
  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-16">
        <Empty
          title="No se pudo cargar la sesión"
          text={error}
          action={<Button variant="verm" onClick={() => void load()}>Reintentar</Button>}
        />
        <div className="mt-6 text-center">
          <Link href="/app" className="label text-warm hover:text-ink">← Volver al panel</Link>
        </div>
      </div>
    );
  }

  if (routines === null) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-3 text-warm">
        <Spinner />
        <span className="label">Cargando tu sesión…</span>
      </div>
    );
  }

  /* ---------- SELECCIÓN ---------- */
  if (phase === "idle" && !startedRef.current) {
    return (
      <div className="mx-auto max-w-4xl px-5 py-8 sm:px-8">
        <div className="rule-b flex items-end justify-between gap-4 pb-4">
          <div className="flex items-start gap-4">
            <span className="tnum mt-1.5 text-[13px] text-verm">08</span>
            <div>
              <h1 className="text-[clamp(1.75rem,5vw,2.75rem)]">Entrenar</h1>
              <p className="mt-2 max-w-xl text-[15px] text-warm">
                Elige el bloque de hoy. Sonidos de arranque, descanso y fanfarria final incluidos.
              </p>
            </div>
          </div>
          <span className="tnum text-[13px] text-warm">{routines.length} rutinas</span>
        </div>

        {routines.length === 0 ? (
          <div className="mt-8">
            <Empty
              icon={<Pictogram name="burpee" className="h-20 w-20" width={8} />}
              title="No hay rutinas para hoy"
              text="Crea un bloque en la sección de rutinas y aparecerá aquí listo para empezar."
              action={
                <Link href="/app/rutinas" className="inline-flex h-11 items-center bg-verm px-5 text-[13px] font-bold uppercase text-white">
                  Crear rutina
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {routines.map((r, i) => (
              <button
                key={r.id}
                onClick={() => setSelectedId(r.id)}
                className={cx(
                  "flex gap-4 border p-4 text-left transition-all",
                  selectedId === r.id ? "border-verm bg-ink text-paper" : "border-rule bg-paper-2 hover:border-ink",
                )}
              >
                <Pictogram
                  name={r.exercises[0]?.pictogram ?? "sentadilla"}
                  className={cx("h-16 w-16 shrink-0", selectedId === r.id ? "text-verm" : "text-ink")}
                  width={8.5}
                />
                <div className="min-w-0">
                  <span className={cx("tnum text-[12px]", selectedId === r.id ? "text-verm" : "text-warm")}>
                    {String(i + 1).padStart(2, "0")} · {r.day}
                  </span>
                  <span
                    className={cx(
                      "label border px-1.5 py-[3px] leading-none",
                      r.location === "gimnasio"
                        ? "border-ochre text-ochre"
                        : selectedId === r.id
                          ? "border-white/40 text-white/70"
                          : "border-court text-court",
                    )}
                  >
                    {r.location === "gimnasio" ? "Gimnasio" : "Casa"}
                  </span>
                  <h2 className="mt-1 text-[17px] leading-tight">{r.name}</h2>
                  <p className={cx("mt-1 text-[13.5px]", selectedId === r.id ? "text-paper/70" : "text-warm")}>
                    {r.focus} · <span className="tnum">{r.durationMin} min</span> ·{" "}
                    <span className="tnum">{r.exercises.reduce((a, e) => a + e.sets, 0)} series</span>
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}

        {routines.length > 0 ? (
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button variant="verm" size="lg" onClick={begin}>
              <Play size={17} /> Empezar sesión
            </Button>
            <Link href="/app" className="label text-warm hover:text-ink">Cancelar</Link>
          </div>
        ) : null}
      </div>
    );
  }

  /* ---------- FINALIZADA ---------- */
  if (phase === "done") {
    const minutes = Math.max(1, Math.round(elapsed / 60));
    const kcal = Math.round(minutes * 8.5);
    return (
      <div className="min-h-[80vh] bg-ink text-paper">
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 0.8, 0.24, 1] }}
          className="h-3 origin-left bg-verm"
        />
        <div className="mx-auto max-w-4xl px-5 py-14 sm:px-8">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.4 }}>
            <span className="tnum text-[13px] text-verm">SESIÓN COMPLETADA</span>
            <h1 className="mt-4 text-[clamp(2.2rem,9vw,4.5rem)] leading-[0.9]">
              {routine?.name}
            </h1>

            <div className="mt-10 grid gap-px bg-white/15 sm:grid-cols-3">
              <div className="bg-ink p-6">
                <span className="label text-white/45">Calorías</span>
                <div className="tnum mt-2 text-[clamp(3rem,12vw,4.5rem)] font-semibold leading-none text-verm">{kcal}</div>
                <span className="label text-white/45">kcal</span>
              </div>
              <div className="bg-ink p-6">
                <span className="label text-white/45">Tiempo</span>
                <div className="tnum mt-2 text-[clamp(3rem,12vw,4.5rem)] font-semibold leading-none">{mm}:{ss}</div>
                <span className="label text-white/45">min</span>
              </div>
              <div className="bg-ink p-6">
                <span className="label text-white/45">Series</span>
                <div className="tnum mt-2 text-[clamp(3rem,12vw,4.5rem)] font-semibold leading-none">{steps.length}</div>
                <span className="label text-white/45">completadas</span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {routine?.exercises.slice(0, 6).map((e) => (
                <span key={e.name} className="border border-white/25 px-3 py-1.5 text-[13.5px] text-paper/80">
                  ✓ {e.name}
                </span>
              ))}
            </div>

            <div className="mt-10 flex flex-wrap gap-3">
              <Link
                href="/app"
                className="inline-flex h-14 items-center bg-verm px-7 text-[14px] font-bold uppercase tracking-wider text-white hover:bg-verm-dark"
              >
                Volver al panel
              </Link>
              <Link
                href="/app/progreso"
                className="inline-flex h-14 items-center border border-white/40 px-7 text-[14px] font-bold uppercase tracking-wider hover:bg-paper hover:text-ink"
              >
                Ver progreso
              </Link>
              <button
                onClick={() => {
                  startedRef.current = false;
                  setStepIdx(0);
                  setElapsed(0);
                  setPhase("idle");
                }}
                className="inline-flex h-14 items-center px-4 text-[13px] uppercase tracking-wider text-white/60 hover:text-paper"
              >
                Entrenar otra rutina
              </button>
            </div>
            {saving ? (
              <p className="mt-6 flex items-center gap-2 text-white/60">
                <Spinner className="h-4 w-4" /> Guardando la sesión…
              </p>
            ) : null}
          </motion.div>
        </div>
      </div>
    );
  }

  /* ---------- REPRODUCTOR ---------- */
  const totalSets = steps.length;
  const setNumber = stepIdx + 1;
  const exNumber = current ? current.exercise.sets : 0;
  const setWithinExercise = current ? (current.index % 10) + 1 : 1;

  return (
    <div className="flex min-h-[80vh] flex-col">
      {/* Barra superior */}
      <div className="flex items-center justify-between gap-3 bg-ink px-4 py-3 text-paper sm:px-6">
        <div className="min-w-0">
          <span className="tnum text-[12px] text-verm">EN CURSO</span>
          <h1 className="truncate text-[17px] text-paper">{routine?.name}</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="tnum text-[17px]">
            {mm}:{ss}
          </span>
          <button onClick={toggleSound} aria-label="Sonido" className="p-2 text-paper/70 hover:text-verm">
            {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <Link href="/app" aria-label="Salir" className="p-2 text-paper/70 hover:text-verm">
            <X size={20} />
          </Link>
        </div>
      </div>

      {/* Progreso */}
      <div className="h-2 w-full bg-paper-3">
        <motion.div
          className="h-full bg-verm"
          animate={{ width: `${Math.round(progress * 100)}%` }}
          transition={{ duration: 0.35 }}
        />
      </div>
      <div className="flex items-center justify-between px-4 py-2 sm:px-6">
        <span className="label text-warm">
          Ejercicio <span className="tnum">{Math.min(stepIdx + 1, totalSets)}</span> de{" "}
          <span className="tnum">{totalSets}</span>
        </span>
        <span className="label text-warm">
          {current ? `${current.exercise.name} · ${current.exercise.reps}` : ""}
        </span>
      </div>

      {/* Escenario */}
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-6 sm:px-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${stepIdx}-${phase}`}
            initial={{ opacity: 0, x: 36 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -36 }}
            transition={{ duration: 0.26, ease: [0.22, 0.8, 0.24, 1] }}
            className="flex w-full max-w-2xl flex-col items-center text-center"
          >
            {/* Anillo */}
            <div className="relative">
              <svg viewBox="0 0 300 300" className="h-[260px] w-[260px] sm:h-[300px] sm:w-[300px]">
                <circle cx="150" cy="150" r={R} fill="none" stroke="#DAD4C7" strokeWidth="10" />
                <circle
                  cx="150"
                  cy="150"
                  r={R}
                  fill="none"
                  stroke={phase === "rest" ? "#2E5E4E" : "#E1462B"}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={CIRC}
                  strokeDashoffset={
                    CIRC *
                    (phase === "rest" ? 1 - Math.max(0, remaining / Math.max(1, restTotal)) : progress)
                  }
                  transform="rotate(-90 150 150)"
                  style={{ transition: "stroke-dashoffset 0.9s linear" }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                {phase === "rest" ? (
                  <>
                    <span className="label text-court">Descanso</span>
                    <span className="tnum text-[68px] font-semibold leading-none text-ink">{remaining}</span>
                    <span className="label text-warm">segundos</span>
                  </>
                ) : (
                  <Pictogram
                    name={current?.exercise.pictogram ?? "sentadilla"}
                    className="h-[168px] w-[168px] text-ink sm:h-[190px] sm:w-[190px]"
                    width={8}
                  />
                )}
              </div>
            </div>

            <div className="mt-6">
              <Badge tone={phase === "rest" ? "court" : "verm"}>
                {phase === "rest"
                  ? "Siguiente: " + (nextStep?.exercise.name ?? "última serie")
                  : `Serie ${setWithinExercise} de ${exNumber}`}
              </Badge>
              <h2 className="mt-3 text-[clamp(1.6rem,6vw,2.6rem)]">
                {phase === "rest" ? "Respira" : current?.exercise.name}
              </h2>
              <p className="mt-2 text-[16px] text-warm">
                {phase === "rest" ? (
                  <>
                    Vuelve al principio en <span className="tnum font-semibold text-ink">{remaining} s</span> ·{" "}
                    {nextStep ? nextStep.exercise.reps : ""}
                  </>
                ) : (
                  <>
                    <span className="tnum font-semibold text-ink">{current?.exercise.reps}</span> repeticiones · descanso{" "}
                    <span className="tnum">{current?.exercise.rest} s</span>
                  </>
                )}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Controles */}
        <div className="mt-8 flex w-full max-w-2xl flex-col gap-3 sm:flex-row">
          {phase === "rest" ? (
            <>
              <Button variant="outline" size="lg" className="flex-1" onClick={goToNext}>
                <SkipForward size={17} /> Saltar descanso
              </Button>
              <Button variant="primary" size="lg" className="flex-1" onClick={() => setPhase("work")}>
                <Pause size={17} /> Pausar
              </Button>
            </>
          ) : phase === "paused" ? (
            <Button variant="verm" size="lg" className="flex-1" onClick={() => setPhase("work")}>
              <Play size={17} /> Continuar
            </Button>
          ) : (
            <>
              <Button variant="verm" size="lg" className="flex-1" onClick={completeSet}>
                <Check size={19} /> Serie completada
              </Button>
              <Button variant="outline" size="lg" onClick={() => setPhase("paused")}>
                <Pause size={17} /> Pausa
              </Button>
              <Button
                variant="ghost"
                size="lg"
                onClick={() => setRemaining(1)}
                disabled={stepIdx + 1 >= steps.length}
                className="hidden sm:inline-flex"
              >
                <SkipForward size={17} /> Saltar
              </Button>
            </>
          )}
        </div>

        {phase === "paused" ? (
          <p className="mt-4 text-center text-[15px] text-warm">En pausa. Cuando quieras, seguimos.</p>
        ) : null}
      </div>
    </div>
  );
}
