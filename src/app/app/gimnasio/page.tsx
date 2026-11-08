import Link from "next/link";
import { Badge, Ficha } from "@/components/ui";
import Pictogram from "@/components/Pictogram";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const SESSION: Array<{ time: string; title: string; text: string; p: string }> = [
  { time: "0–7 min", title: "Calentamiento", text: "Cinta suave o bicicleta 5 minutos y movilidad de hombros, cadera y tobillos.", p: "salto" },
  { time: "7–12 min", title: "Series de aproximación", text: "Dos series al 50 % y 70 % del peso que vas a usar. Nunca empieces en frío con carga máxima.", p: "maquina" },
  { time: "12–35 min", title: "Bloque de fuerza", text: "4 o5 ejercicios, 3-4 series cada uno. Empieza por prensa, remo o press y cierra con aislamientos.", p: "prensa" },
  { time: "35–42 min", title: "Cardio o core", text: "10 minutos de cinta a ritmo conversacional o 3 rondas de plancha de 40 segundos.", p: "plancha" },
  { time: "42–45 min", title: "Vuelta a la calma", text: "Caminar 2 minutos y estirar 30 segundos por grupo muscular, sin rebotes.", p: "estirar" },
];

const MACHINES: Array<{ name: string; p: string; setup: string; error: string }> = [
  { name: "Prensa de piernas", p: "prensa", setup: "Pies a la anchura de hombros en la placa, asiento a la altura de la cadera.", error: "Despegar la zona lumbar del respaldo al bajar." },
  { name: "Press de pecho en máquina", p: "maquina", setup: "Manillas a la altura del pecho y hombros abajo.", error: "Bloquear los codos al final del movimiento." },
  { name: "Jalón al pecho", p: "polea", setup: "Muslo sujeto bajo el rodillo, pecho arriba, barra hasta la clavícula.", error: "Inclinarse hacia atrás y tirar con impulso." },
  { name: "Remo en polea baja", p: "polea", setup: "Pecho apoyado en el apoyo, espalda neutra, pies apoyados.", error: "Redondear la espalda al estirar los brazos." },
  { name: "Extensión de cuádriceps", p: "maquina", setup: "Eje alineado con la rodilla y tope justo por debajo del rango completo.", error: "Poner el tope demasiado abajo y rebotar." },
  { name: "Curl femoral", p: "maquina", setup: "Cadera pegada al banco y talones acercándose al glúteo.", error: "Levantar la cadera para mover más peso." },
  { name: "Abdominal en máquina", p: "crunch", setup: "Espalda pegada al respaldo y rango corto.", error: "Tirar con los brazos en lugar del abdomen." },
  { name: "Hombro en máquina", p: "press", setup: "Manillas a la altura de las orejas, abdomen firme.", error: "Subir por encima de la línea de la cabeza." },
  { name: "Polea alta para tríceps", p: "polea", setup: "Codos pegados al torso, peso controlado.", error: "Separar los codos y balancear el cuerpo." },
  { name: "Cinta de correr", p: "salto", setup: "3 minutos caminando y sube 0,5 km/h por minuto hasta tu ritmo.", error: "Empezar directamente a ritmo de carrera." },
];

const RULES: Array<{ title: string; text: string }> = [
  { title: "Deja repeticiones en reserva", text: "Sin alguien vigilando, no vayas al fallo: termina cada serie con 1-2 repeticiones en el tanque. Es la forma más segura de progresar en solitario." },
  { title: "Ajusta antes de cargar", text: "Asiento, tope, anclajes y discos en ese orden. Si cambias de máquina, vuelve a ajustar: lo que valía para el compañero no vale para ti." },
  { title: "Comprueba el pin dos veces", text: "En poleas y prensas verifica que el pin entra del todo y que hay seguro. Un anclaje a medias convierte una serie en un susto." },
  { title: "El dolor articular no se aguanta", text: "Molestia muscular difusa: adelante. Dolor agudo en articulación, tendón o lumbar: para, baja el rango o cambia el ejercicio." },
  { title: "Anota tus pesos", text: "Cada semana repite la misma máquina con 2,5-5 kg más o una repetición más. Sin registro no hay progresión: solo sensaciones." },
];

const ETIQUETTA = [
  "Toalla sobre el banco y limpia el aparato al terminar.",
  "Devuelve los discos al sitio y deja el peso que encontraste.",
  "Comparte la máquina en horas punta: una serie, un turno.",
  "Usa un temporizador de descanso en lugar del móvil.",
  "No te apoyes en las máquinas ni bloquees el espejo.",
];

export default async function GimnasioPage() {
  const user = await getSessionUser();

  return (
    <div>
      {/* Cabecera con imagen */}
      <section className="relative overflow-hidden bg-ink text-paper">
        <img
          src="/images/gimnasio.jpg"
          alt="Sala de gimnasio con máquinas y barra"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-transparent" />
        <div className="relative mx-auto max-w-6xl px-5 py-12 sm:px-8">
          <span className="tnum text-[13px] text-verm">04 · GUÍA DE GIMNASIO</span>
          <h1 className="mt-4 max-w-3xl text-[clamp(2rem,7vw,4rem)] leading-[0.9]">
            Entrenar en el gimnasio
            <br />
            <span className="text-verm">sin entrenador</span>
          </h1>
          <p className="mt-5 max-w-xl text-[16.5px] text-paper/75">
            Qué hacer durante 45 minutos, cómo ajustar cada máquina, cinco reglas de seguridad y la etiqueta del
            salón. Todo lo que normalmente te diría un entrenador personal, aquí.
          </p>
          <div className="mt-7 flex flex-wrap gap-2">
            <Badge tone="verm">Principiante</Badge>
            <Badge tone="verm">Intermedio</Badge>
            <Badge tone="verm">Avanzado</Badge>
            <span className="label self-center text-paper/50">sin necesidad de cita</span>
          </div>
        </div>
      </section>

      {/* Sesión de 45 minutos */}
      <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        <div className="rule-b flex items-end gap-4 pb-3">
          <span className="tnum text-[13px] text-verm">01</span>
          <h2 className="text-[clamp(1.35rem,4vw,2rem)]">Tu sesión en 45 minutos</h2>
        </div>
        <ol className="mt-6 grid gap-px bg-rule sm:grid-cols-2 lg:grid-cols-5">
          {SESSION.map((s, i) => (
            <li key={s.title} className="flex flex-col bg-paper-2 p-5">
              <div className="flex items-start justify-between">
                <span className="tnum text-[12px] text-verm">{String(i + 1).padStart(2, "0")}</span>
                <Pictogram name={s.p} className="h-14 w-14" width={9} />
              </div>
              <span className="tnum mt-4 text-[12px] text-court">{s.time}</span>
              <h3 className="mt-1 text-[16px]">{s.title}</h3>
              <p className="mt-2 text-[14px] text-warm">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Máquinas */}
      <section className="bg-paper-2 py-12">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="rule-b flex items-end gap-4 pb-3">
            <span className="tnum text-[13px] text-verm">02</span>
            <h2 className="text-[clamp(1.35rem,4vw,2rem)]">Máquinas paso a paso</h2>
          </div>
          <div className="mt-6 grid gap-px bg-rule sm:grid-cols-2">
            {MACHINES.map((m, i) => (
              <article key={m.name} className="flex gap-4 bg-paper-2 p-5">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center border border-rule bg-paper">
                  <Pictogram name={m.p} className="h-14 w-14" width={9} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="tnum text-[12px] text-verm">{String(i + 1).padStart(2, "0")}</span>
                    <h3 className="text-[16px]">{m.name}</h3>
                  </div>
                  <p className="mt-1.5 text-[14.5px] text-ink/80">
                    <span className="label mr-1.5 text-court">Ajuste</span>
                    {m.setup}
                  </p>
                  <p className="mt-1.5 text-[14.5px] text-warm">
                    <span className="label mr-1.5 text-verm">Error</span>
                    {m.error}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Reglas + etiqueta */}
      <section className="mx-auto grid max-w-6xl gap-6 px-5 py-12 sm:px-8 lg:grid-cols-[1.4fr_1fr]">
        <Ficha num="03 · SEGURIDAD">
          <div className="p-5">
            <h2 className="text-[20px]">Cinco reglas sin entrenador delante</h2>
            <ol className="mt-4 divide-y divide-rule">
              {RULES.map((r, i) => (
                <li key={r.title} className="flex gap-4 py-4">
                  <span className="tnum text-[15px] text-verm">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="text-[16px]">{r.title}</h3>
                    <p className="mt-1 text-[14.5px] text-warm">{r.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Ficha>

        <div className="space-y-6">
          <Ficha num="04 · ETIQUETA">
            <div className="p-5">
              <h2 className="text-[20px]">Convivencia del salón</h2>
              <ul className="mt-4 space-y-3">
                {ETIQUETTA.map((e) => (
                  <li key={e} className="flex gap-3 text-[14.5px] text-ink/85">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-court" />
                    {e}
                  </li>
                ))}
              </ul>
            </div>
          </Ficha>

          <section className="grain bg-ink p-5 text-paper">
            <span className="tnum text-[13px] text-verm">05 · TU PLAN</span>
            <h2 className="mt-3 text-[22px]">Llévate el plan al salón</h2>
            <p className="mt-2 text-[15px] text-paper/70">
              Cambia tu modalidad a <strong className="text-paper">gimnasio</strong> en los ajustes y la app generará
              rutinas con máquinas, poleas y barra.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                href="/app/rutinas"
                className="inline-flex h-11 items-center bg-verm px-5 text-[13px] font-bold uppercase tracking-wider text-white hover:bg-verm-dark"
              >
                Ver mis rutinas
              </Link>
              <Link
                href="/app/ajustes"
                className="inline-flex h-11 items-center border border-white/40 px-5 text-[13px] font-bold uppercase tracking-wider hover:bg-paper hover:text-ink"
              >
                Cambiar modalidad
              </Link>
            </div>
          </section>
        </div>
      </section>

      {user ? (
        <section className="mx-auto max-w-6xl px-5 pb-12 sm:px-8">
          <div className="rule-t flex flex-wrap items-center justify-between gap-4 pt-6">
            <p className="max-w-lg text-[15px] text-warm">
              ¿Entrenas los dos sitios? En la biblioteca encontrarás ejercicios etiquetados para casa y para gimnasio.
            </p>
            <Link href="/app/ejercicios" className="label text-verm hover:underline">
              Ir a la biblioteca de ejercicios →
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}
