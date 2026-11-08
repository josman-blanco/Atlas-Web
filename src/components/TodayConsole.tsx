"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Badge, cx } from "@/components/ui";
import Pictogram from "@/components/Pictogram";

type Option = {
  id: number;
  name: string;
  focus: string;
  durationMin: number;
  kcal: number;
  optional: boolean;
  location: string;
  note: string;
  exercises: { name: string; sets: number; reps: string; pictogram?: string }[];
};

/**
 * Franja negra de la sesión de hoy. Si la persona entrena en casa y en el
 * gimnasio, permite alternar entre las dos propuestas del día.
 */
export default function TodayConsole({
  options,
  defaultLocation,
  dayLabel,
}: {
  options: Option[];
  defaultLocation: string;
  dayLabel: string;
}) {
  const [place, setPlace] = useState(
    options.find((o) => o.location === defaultLocation)?.location ?? options[0]?.location ?? "casa",
  );

  useEffect(() => {
    if (!options.some((o) => o.location === place)) {
      setPlace(options[0]?.location ?? "casa");
    }
  }, [options, place]);

  const current = options.find((o) => o.location === place) ?? options[0] ?? null;
  const twoPlaces = options.length > 1;

  if (!current) {
    return (
      <section className="grain bg-ink text-paper">
        <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
          <span className="tnum text-[13px] text-verm">SESIÓN DE HOY</span>
          <h2 className="mt-4 text-[clamp(1.6rem,5vw,2.6rem)]">Sin rutinas todavía</h2>
          <p className="mt-3 max-w-md text-paper/70">
            Crea tu primer bloque de entrenamiento y aparecerá aquí, listo para empezar.
          </p>
          <Link
            href="/app/rutinas"
            className="mt-6 inline-flex h-12 items-center bg-verm px-6 text-[13px] font-bold uppercase tracking-wider text-white hover:bg-verm-dark"
          >
            Crear rutina
          </Link>
        </div>
      </section>
    );
  }

  const isGym = current.location === "gimnasio";

  return (
    <section className="grain bg-ink text-paper">
      <div className="mx-auto max-w-6xl px-5 py-9 sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <span className="tnum text-[13px] text-verm">
                {current.optional ? "SESIÓN OPCIONAL · DESCANSO" : "SESIÓN DE HOY"}
              </span>
              <span className="h-px w-16 bg-white/25" />
              <span className="label text-white/45">{dayLabel}</span>
            </div>

            {/* Alternador casa / gimnasio */}
            {twoPlaces ? (
              <div className="mt-4 inline-flex border border-white/25">
                {options.map((o) => (
                  <button
                    key={o.location}
                    onClick={() => setPlace(o.location)}
                    className={cx(
                      "flex items-center gap-2 px-4 py-2 text-[12px] font-bold uppercase tracking-wider transition-colors",
                      o.location === place ? "bg-verm text-white" : "text-white/60 hover:text-paper",
                    )}
                  >
                    <Pictogram name={o.location === "gimnasio" ? "maquina" : "estirar"} className="h-4 w-4" width={11} />
                    {o.location === "gimnasio" ? "Gimnasio" : "En casa"}
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-4">
                <Badge tone={isGym ? "ochre" : "neutral"}>
                  {isGym ? "Gimnasio" : "Entrenamiento en casa"}
                </Badge>
              </div>
            )}

            <motion.h2
              key={current.id}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 0.8, 0.24, 1] }}
              className="mt-4 text-[clamp(1.9rem,6vw,3.4rem)] text-paper"
            >
              {current.name}
            </motion.h2>

            <div className="mt-4 flex flex-wrap items-center gap-x-7 gap-y-2 text-paper/70">
              <span className="tnum text-[15px]">{current.durationMin} min</span>
              <span className="tnum text-[15px]">{current.kcal} kcal</span>
              <span className="tnum text-[15px]">{current.exercises.length} ejercicios</span>
              <span className="label text-white/40">{current.focus}</span>
            </div>

            {current.note ? (
              <p className="mt-4 max-w-2xl border-l-2 border-verm pl-3 text-[15px] text-paper/70">{current.note}</p>
            ) : null}

            <div className="mt-5 flex flex-wrap gap-2">
              {current.exercises.slice(0, 5).map((e, i) => (
                <span key={`${e.name}-${i}`} className="border border-white/20 px-2.5 py-1 text-[13px] text-paper/80">
                  <span className="tnum mr-2 text-verm">{String(i + 1).padStart(2, "0")}</span>
                  {e.name}
                  <span className="tnum ml-2 text-white/45">
                    {e.sets}×{e.reps}
                  </span>
                </span>
              ))}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/app/entrenar"
                className="inline-flex h-14 items-center gap-2 bg-verm px-7 text-[14px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-verm-dark"
              >
                <Pictogram name={isGym ? "maquina" : "burpee"} className="h-6 w-6" width={11} />
                Comenzar sesión
              </Link>
              <Link
                href={`/app/rutinas/${current.id}`}
                className="inline-flex h-14 items-center border border-white/35 px-6 text-[13px] font-bold uppercase tracking-wider text-paper transition-colors hover:bg-paper hover:text-ink"
              >
                Ver rutina
              </Link>
            </div>
          </div>

          <div className="hidden shrink-0 text-right sm:block">
            <Pictogram
              name={current.exercises[0]?.pictogram ?? "sentadilla"}
              className="h-44 w-44 text-verm lg:h-56 lg:w-56"
              width={8}
            />
            <div className="tnum mt-2 text-[13px] text-white/40">{dayLabel}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
