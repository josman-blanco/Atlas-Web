import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/db";
import { tips, type User } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { bmi, bmiLabel, formatDate, goalLabel, greeting } from "@/lib/fitness";
import { getPlan } from "@/server/plan";
import Pictogram from "@/components/Pictogram";
import TodayConsole from "@/components/TodayConsole";
import WeightChart from "@/components/WeightChart";
import { Badge, Ficha, Meter, Spinner, Toast } from "@/components/ui";
import { Dumbbell, Flame, Timer } from "lucide-react";

export const dynamic = "force-dynamic";

function Skeleton() {
  return (
    <div className="space-y-4 px-5 py-8 sm:px-8">
      <div className="flex items-center gap-3 text-warm">
        <Spinner />
        <span className="label">Calculando tu plan del día…</span>
      </div>
      <div className="h-56 animate-pulse bg-ink/90" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-32 animate-pulse bg-paper-3" />
        ))}
      </div>
    </div>
  );
}

async function Dashboard({ user }: { user: User }) {
  const plan = await getPlan(user);
  const allTips = await db.select().from(tips).orderBy(tips.id);
  const tip = allTips.length ? allTips[new Date().getDate() % allTips.length] : null;

  const today = plan.today;
  const routine = plan.todayRoutine;
  const first = plan.stats.weightSeries[0];
  const current = user.weightKg;
  const totalDelta = first ? current - first.weight : 0;
  const imc = bmi(current, user.heightCm);
  const now = new Date();
  const dateLabel = now.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div>
      {/* Cabecera */}
      <div className="mx-auto max-w-6xl px-5 pb-6 pt-8 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="label text-verm">{dateLabel}</span>
            <h1 className="mt-2 text-[clamp(1.9rem,6vw,3rem)]">
              {greeting(now)}, {user.name.split(" ")[0]}
            </h1>
            <p className="mt-2 max-w-xl text-[15px] text-warm">
              Objetivo <strong className="text-ink">{user.goal}</strong> · {goalLabel(user.goal)} · nivel{" "}
              <strong className="text-ink capitalize">{user.level}</strong>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="ochre">Racha {plan.stats.streak} días</Badge>
            <Badge tone="court">{plan.stats.sessionsWeek}/{plan.stats.sessionsGoal} esta semana</Badge>
          </div>
        </div>
      </div>

      {/* CONSOLA DE HOY — franja negra a todo el ancho */}
      <TodayConsole
        options={plan.todayOptions}
        defaultLocation={user.location}
        dayLabel={`${today?.short ?? ""} · ${today?.day ?? ""}`}
      />

      {/* RUTA SEMANAL */}
      <section className="mx-auto max-w-6xl px-5 pt-10 sm:px-8">
        <div className="rule-b flex items-end justify-between gap-4 pb-3">
          <div className="flex items-baseline gap-4">
            <span className="tnum text-[13px] text-verm">01</span>
            <h2 className="text-[clamp(1.25rem,3.5vw,1.75rem)]">Ruta de la semana</h2>
          </div>
          <Link href="/app/rutinas" className="label text-warm hover:text-ink">Editar rutinas →</Link>
        </div>
        <div className="grid grid-cols-2 gap-px bg-rule sm:grid-cols-4 lg:grid-cols-7">
          {plan.week.map((d) => {
            const isToday = d.index === (now.getDay() === 0 ? 6 : now.getDay() - 1);
            return (
              <div
                key={d.day}
                className={`flex min-h-[132px] flex-col p-3 ${isToday ? "bg-ink text-paper" : "bg-paper-2"}`}
              >
                <div className="flex items-center justify-between">
                  <span className={`tnum text-[12px] ${isToday ? "text-verm" : "text-warm"}`}>{d.short.toUpperCase()}</span>
                  {d.done ? (
                    <span className="flex h-4 w-4 items-center justify-center bg-court text-[10px] text-white">✓</span>
                  ) : null}
                </div>
                <span className={`mt-2 text-[14px] font-semibold leading-tight ${isToday ? "text-paper" : ""}`}>
                  {d.name}
                </span>
                <span className={`mt-auto pt-2 text-[12px] ${isToday ? "text-paper/60" : "text-warm"}`}>
                  <span className="tnum">{d.duration} min</span> · <span className="tnum">{d.kcal} kcal</span>
                  {d.location ? (
                    <span className={d.location === "gimnasio" ? "ml-1 text-ochre" : "ml-1 text-court"}>
                      · {d.location === "gimnasio" ? "gimnasio" : "casa"}
                    </span>
                  ) : null}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* CIFRAS */}
      <section className="mx-auto max-w-6xl px-5 pt-10 sm:px-8">
        <div className="rule-b flex items-baseline gap-4 pb-3">
          <span className="tnum text-[13px] text-verm">02</span>
          <h2 className="text-[clamp(1.25rem,3.5vw,1.75rem)]">Tus cifras</h2>
        </div>
        <div className="grid gap-px bg-rule sm:grid-cols-2 lg:grid-cols-4">
          <div className="bg-paper-2 p-5">
            <span className="label text-warm">Peso actual</span>
            <div className="tnum mt-3 text-[38px] font-semibold leading-none">{current.toFixed(1)}<span className="text-[16px] text-warm"> kg</span></div>
            <div className="mt-2 tnum text-[13px]" style={{ color: totalDelta <= 0 ? "#2E5E4E" : "#E1462B" }}>
              {totalDelta > 0 ? "+" : ""}{totalDelta.toFixed(1)} kg desde el inicio
            </div>
          </div>
          <div className="bg-paper-2 p-5">
            <span className="label text-warm">Objetivo diario</span>
            <div className="tnum mt-3 text-[38px] font-semibold leading-none">{plan.targets.kcal}<span className="text-[16px] text-warm"> kcal</span></div>
            <div className="mt-2 text-[13px] text-warm">
              P {plan.targets.protein} g · C {plan.targets.carbs} g · G {plan.targets.fat} g
            </div>
          </div>
          <div className="bg-paper-2 p-5">
            <span className="label text-warm">Minutos esta semana</span>
            <div className="tnum mt-3 text-[38px] font-semibold leading-none">{plan.stats.weekMinutes}</div>
            <div className="mt-3">
              <Meter value={plan.stats.weekMinutes} max={plan.stats.sessionsGoal * 40} tone="court" />
            </div>
          </div>
          <div className="bg-paper-2 p-5">
            <span className="label text-warm">IMC</span>
            <div className="tnum mt-3 text-[38px] font-semibold leading-none">{imc}</div>
            <div className="mt-2 text-[13px] text-warm">{bmiLabel(imc)} · {user.heightCm} cm</div>
          </div>
        </div>
      </section>

      {/* CHECK-IN */}
      {plan.stats.pendingCheckin ? (
        <section className="mx-auto max-w-6xl px-5 pt-10 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-2 border-verm bg-verm-soft p-5">
            <div className="flex items-start gap-4">
              <span className="tnum text-[13px] text-verm">03</span>
              <div>
                <h3 className="text-[18px] text-verm-dark">Check-in semanal pendiente</h3>
                <p className="mt-1 max-w-xl text-[15px] text-ink/75">
                  Entra tu peso y tus medidas de esta semana para que recalibre la rutina y la dieta de los próximos 7 días.
                </p>
              </div>
            </div>
            <Link
              href="/app/progreso"
              className="inline-flex h-12 items-center bg-verm px-6 text-[13px] font-bold uppercase tracking-wider text-white hover:bg-verm-dark"
            >
              Hacer check-in
            </Link>
          </div>
        </section>
      ) : null}

      {/* PROGRESO + CONSEJO */}
      <section className="mx-auto grid max-w-6xl gap-6 px-5 py-10 sm:px-8 lg:grid-cols-[1.4fr_1fr]">
        <Ficha num="04 · PROGRESO">
          <div className="flex items-baseline justify-between px-5 pt-4">
            <h2 className="text-[20px]">Evolución del peso</h2>
            <span className="label text-warm">{plan.stats.weightSeries.length} registros</span>
          </div>
          <div className="px-4 pb-5 pt-4">
            <WeightChart data={plan.stats.weightSeries} />
          </div>
          {plan.stats.lastCheckin ? (
            <div className="rule-t bg-paper px-5 py-4">
              <span className="label text-warm">Último check-in · {formatDate(plan.stats.lastCheckin.weekStart)}</span>
              <p className="mt-1.5 text-[15px] italic text-ink/80">“{plan.stats.lastCheckin.notes || "Sin notas."}”</p>
            </div>
          ) : null}
        </Ficha>

        <div className="space-y-6">
          <Ficha num="05 · AGUA">
            <div className="p-5">
              <h2 className="text-[20px]">Hidratación</h2>
              <div className="tnum mt-3 text-[34px] font-semibold leading-none">
                {plan.targets.waterL} <span className="text-[15px] text-warm">L / día</span>
              </div>
              <div className="mt-4">
                <Meter value={0} max={100} tone="court" height={10} />
              </div>
              <p className="mt-3 text-[13px] text-warm">
                Lleva una botella de 750 ml: rellénala {Math.ceil(plan.targets.waterL / 0.75)} veces al día.
              </p>
            </div>
          </Ficha>

          {tip ? (
            <Ficha num="06 · CONSEJO DEL DÍA">
              <div className="p-5">
                <div className="flex items-start gap-4">
                  <Pictogram name="respirar" className="h-14 w-14 shrink-0 text-court" width={9} />
                  <div>
                    <span className="label text-court">{tip.category}</span>
                    <h3 className="mt-1 text-[17px]">{tip.title}</h3>
                  </div>
                </div>
                <p className="mt-3 text-[15px] text-warm">{tip.body}</p>
                <Link href="/app/consejos" className="label mt-4 inline-block text-verm hover:underline">
                  Ver todos los consejos →
                </Link>
              </div>
            </Ficha>
          ) : null}
        </div>
      </section>
    </div>
  );
}

export default async function DashboardPage() {
  const user = await requireUser();
  return (
    <Suspense fallback={<Skeleton />}>
      <Dashboard user={user} />
    </Suspense>
  );
}


