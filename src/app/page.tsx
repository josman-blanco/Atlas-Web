import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import Pictogram from "@/components/Pictogram";
import { Badge } from "@/components/ui";

export const dynamic = "force-dynamic";

const STEPS: Array<{ num: string; title: string; text: string; p: string }> = [
  {
    num: "01",
    title: "Rellena tu ficha",
    text: "Peso, medidas, edad, sexo, nivel y objetivo. Con eso calculamos tu gasto calórico y tu volumen semanal.",
    p: "respirar",
  },
  {
    num: "02",
    title: "Recibe tu plan",
    text: "Rutina del día, series, repeticiones, descansos y las comidas exactas para tu objetivo.",
    p: "sentadilla",
  },
  {
    num: "03",
    title: "Check-in cada semana",
    text: "Entras tus nuevas medidas y la app recalibra la rutina y la dieta de la semana siguiente.",
    p: "estirar",
  },
];

const FEATURES: Array<{ title: string; text: string; p: string }> = [
  { title: "Rutinas diarias", text: "Bloques de lunes a domingo con ejercicios, series y descansos. Edítalos o créalos desde cero.", p: "zancada" },
  { title: "Alimentación a medida", text: "Plan del día con macros calculados sobre tu gasto real. Añade, edita o borra comidas.", p: "press" },
  { title: "Reproductor con sonido", text: "Cronómetro de descanso, pitidos de arranque y fanfarria al completar la sesión.", p: "burpee" },
  { title: "Notificaciones diarias", text: "Un recordatorio a la hora que elijas para que no se te caiga la racha.", p: "gemelos" },
  { title: "Sin conexión", text: "Se instala en el móvil y funciona offline; solo necesita red para sincronizar.", p: "mountain" },
  { title: "Consejos de entrenador", text: "Fichas de técnica, nutrición y recuperación adaptadas a tu nivel.", p: "puente" },
];

export default async function LandingPage() {
  const user = await getSessionUser();
  if (user) redirect("/app");

  return (
    <div className="min-h-screen bg-paper">
      {/* HERO a sangre */}
      <header className="relative min-h-[88vh] overflow-hidden bg-ink text-paper">
        <img
          src="images/hero-entreno.jpg"
          alt="Entrenamiento en casa a primera hora de la mañana"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/20" />
        <div className="relative mx-auto flex min-h-[88vh] max-w-6xl flex-col px-5 py-6 sm:px-8">
          <nav className="flex items-center justify-between">
            <span className="font-display text-[20px] tracking-tight">ATLAS</span>
            <div className="flex items-center gap-3">
              <Link href="/login" className="label border border-paper/40 px-3 py-2 text-paper transition-colors hover:bg-paper hover:text-ink">
                Entrar
              </Link>
              <Link href="/registro" className="label bg-verm px-3 py-2 text-white transition-colors hover:bg-verm-dark">
                Crear ficha
              </Link>
            </div>
          </nav>

          <div className="mt-auto max-w-3xl pb-10 pt-20">
            <span className="label text-verm">Manual de entrenamiento doméstico · v2.6</span>
            <h1 className="mt-4 text-[clamp(2.6rem,10vw,6rem)] leading-[0.86]">
              Entrena en casa
              <br />
              <span className="text-verm">como si te</span>
              <br />
              dirigiera un pro
            </h1>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-paper/75">
              Rutinas diarias <strong className="text-paper">en casa o en el gimnasio</strong>, alimentación saludable
              y consejos calculados sobre tus datos reales. Del principiante al avanzado, con check-in semanal para
              saber qué toca después.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/registro"
                className="inline-flex h-14 items-center bg-verm px-7 text-[14px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-verm-dark"
              >
                Empezar ahora — es gratis
              </Link>
              <Link
                href="/login?demo=1"
                className="inline-flex h-14 items-center border border-paper/50 px-7 text-[14px] font-bold uppercase tracking-wider text-paper transition-colors hover:bg-paper hover:text-ink"
              >
                Ver la demo
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-2">
              <Badge tone="verm">Principiante</Badge>
              <Badge tone="verm">Intermedio</Badge>
              <Badge tone="verm">Avanzado</Badge>
              <span className="label self-center text-paper/50">funciona sin internet</span>
            </div>
          </div>
        </div>
      </header>

      {/* CÓMO FUNCIONA */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <div className="rule-b flex items-end gap-4 pb-4">
          <span className="tnum text-[13px] text-verm">01</span>
          <h2 className="text-[clamp(1.5rem,4vw,2.25rem)]">Cómo funciona</h2>
        </div>
        <div className="grid gap-px bg-rule sm:grid-cols-3">
          {STEPS.map((s) => (
            <article key={s.num} className="grain bg-paper p-6">
              <div className="flex items-start justify-between">
                <span className="tnum text-[13px] text-verm">{s.num}</span>
                <Pictogram name={s.p} className="h-16 w-16 text-ink" width={8} />
              </div>
              <h3 className="mt-6 text-xl">{s.title}</h3>
              <p className="mt-2 text-[15px] text-warm">{s.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* CONTENIDO */}
      <section className="bg-paper-2 py-16">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="rule-b flex items-end gap-4 pb-4">
            <span className="tnum text-[13px] text-verm">02</span>
            <h2 className="text-[clamp(1.5rem,4vw,2.25rem)]">Qué incluye</h2>
          </div>
          <div className="mt-8 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <article key={f.title} className="flex gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center border border-rule bg-paper">
                  <Pictogram name={f.p} className="h-14 w-14" width={8.5} />
                </div>
                <div>
                  <span className="tnum text-[12px] text-verm">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-1 text-lg">{f.title}</h3>
                  <p className="mt-1.5 text-[15px] text-warm">{f.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* LLAMADA FINAL */}
      <section className="bg-verm px-5 py-14 text-white sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <span className="label text-white/70">03 · Empieza hoy</span>
            <h2 className="mt-3 text-[clamp(1.75rem,5vw,3rem)]">
              Tu primera rutina
              <br />a los 3 minutos
            </h2>
          </div>
          <Link
            href="/registro"
            className="inline-flex h-14 items-center bg-ink px-8 text-[14px] font-bold uppercase tracking-wider text-paper transition-transform hover:-translate-y-0.5"
          >
            Crear mi ficha
          </Link>
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-[13px] text-warm sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <span className="label">ATLAS · Entrenador personal en casa</span>
        <span className="tnum">Hecho para cualquier dispositivo móvil · Español</span>
      </footer>
    </div>
  );
}
