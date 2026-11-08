import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { routines } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/fitness";
import Pictogram from "@/components/Pictogram";
import { Badge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function RutinaDetalle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const rows = await db.select().from(routines).where(eq(routines.id, Number(id))).limit(1);
  const r = rows[0];
  if (!r || r.userId !== user.id) notFound();

  const totalSets = r.exercises.reduce((a, e) => a + (e.sets || 0), 0);
  const kcal = Math.round(r.durationMin * 8 * (user.weightKg / 70));

  return (
    <div>
      <section className="grain bg-ink text-paper">
        <div className="mx-auto max-w-6xl px-5 py-9 sm:px-8">
          <Link href="/app/rutinas" className="label text-white/50 hover:text-verm">← Volver a rutinas</Link>
          <div className="mt-4 flex flex-wrap items-start justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="verm">{r.day}</Badge>
                <span className="label text-white/50">{r.focus}</span>
              </div>
              <h1 className="mt-3 text-[clamp(1.9rem,6vw,3.2rem)]">{r.name}</h1>
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-paper/70">
                <span className="tnum text-[15px]">{r.durationMin} min</span>
                <span className="tnum text-[15px]">{kcal} kcal</span>
                <span className="tnum text-[15px]">{r.exercises.length} ejercicios</span>
                <span className="tnum text-[15px]">{totalSets} series totales</span>
              </div>
              {r.note ? <p className="mt-4 max-w-2xl border-l-2 border-verm pl-3 text-paper/75 italic">“{r.note}”</p> : null}
            </div>
            <div className="flex flex-col items-end gap-3">
              <Pictogram name={r.exercises[0]?.pictogram ?? "sentadilla"} className="h-32 w-32 text-verm" width={8} />
              <Link
                href="/app/entrenar"
                className="inline-flex h-12 items-center bg-verm px-6 text-[13px] font-bold uppercase tracking-wider text-white hover:bg-verm-dark"
              >
                Empezar ahora
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-9 sm:px-8">
        <div className="rule-b flex items-baseline gap-4 pb-3">
          <span className="tnum text-[13px] text-verm">01</span>
          <h2 className="text-[clamp(1.25rem,3.5vw,1.75rem)]">Ejercicios del bloque</h2>
          <span className="label ml-auto text-warm">actualizada el {formatDate(new Date().toISOString().slice(0, 10))}</span>
        </div>

        <ol className="mt-5 divide-y divide-rule border-y border-rule">
          {r.exercises.map((e, i) => (
            <li key={`${e.name}-${i}`} className="flex flex-wrap items-center gap-4 bg-paper-2 px-3 py-4 sm:px-4">
              <span className="tnum w-8 text-[15px] text-verm">{String(i + 1).padStart(2, "0")}</span>
              <Pictogram name={e.pictogram ?? "sentadilla"} className="h-14 w-14 shrink-0" width={9} />
              <div className="min-w-[160px] flex-1">
                <h3 className="text-[17px]">{e.name}</h3>
                <p className="mt-0.5 text-[14px] text-warm">
                  <span className="tnum">{e.sets} series</span> de <span className="tnum">{e.reps}</span> · descanso{" "}
                  <span className="tnum">{e.rest} s</span>
                </p>
              </div>
              <div className="hidden gap-1.5 sm:flex">
                {Array.from({ length: Math.min(e.sets, 6) }).map((_, k) => (
                  <span key={k} className="h-6 w-6 border border-ink" />
                ))}
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/app/entrenar"
            className="inline-flex h-13 items-center bg-ink px-6 py-4 text-[13px] font-bold uppercase tracking-wider text-paper hover:bg-ink-2"
          >
            Comenzar sesión
          </Link>
          <Link
            href="/app/rutinas"
            className="inline-flex items-center border border-ink px-6 py-4 text-[13px] font-bold uppercase tracking-wider hover:bg-ink hover:text-paper"
          >
            Editar rutina
          </Link>
        </div>
      </section>
    </div>
  );
}
