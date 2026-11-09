import "dotenv/config";
import { randomBytes, scryptSync } from "crypto";
import { and, eq, isNull } from "drizzle-orm";
import { db, type DbExecutor } from "./index";
import * as t from "./schema";
import { generateStarterMeals, generateStarterPlan } from "../server/plan";

function hash(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

type Ex = [string, string, string, string, string, string, string, number];
// [nombre, grupo, nivel, material, modalidad, pictograma, descripción, kcal/min]

const CATALOG: Ex[] = [
  // ——— Casa / peso corporal ———
  ["Sentadilla con peso corporal", "pierna", "principiante", "peso corporal", "ambos", "sentadilla", "Pies al ancho de hombros, cadera atrás, rodillas en línea con los pies.", 6],
  ["Sentadilla búlgara", "pierna", "intermedio", "mancuernas", "ambos", "sentadilla", "Pie trasero sobre el sofá; baja hasta que la rodilla delantera quede a 90°.", 8],
  ["Zancada caminando", "pierna", "principiante", "peso corporal", "ambos", "zancada", "Paso largo, torso alto, rodilla trasera a poca altura del suelo.", 7],
  ["Peso muerto rumano", "pierna", "intermedio", "mancuernas", "ambos", "peso_muerto", "Piernas semirrígidas, cadera atrás, espalda neutra, cargas pegadas a los muslos.", 9],
  ["Elevación de gemelos", "pierna", "principiante", "peso corporal", "ambos", "gemelos", "Sube a la punta de los pies y baja controlado en 2 segundos.", 4],
  ["Flexión de brazos", "pecho", "principiante", "peso corporal", "ambos", "flexion", "Cuerpo en línea recta, codos a 45°, pecho a dos dedos del suelo.", 7],
  ["Flexión diamante", "pecho", "avanzado", "peso corporal", "ambos", "flexion", "Manos juntas formando rombo; trabaja tríceps y pecho interno.", 8],
  ["Superman", "espalda", "principiante", "peso corporal", "ambos", "superman", "Brazos y piernas se elevan a la vez, mirada al suelo, 2 s arriba.", 5],
  ["Puente de glúteo", "glúteo", "principiante", "peso corporal", "ambos", "puente", "Pisa el suelo, sube la cadera y aprieta glúteos 2 segundos.", 6],
  ["Plancha abdominal", "core", "principiante", "peso corporal", "ambos", "plancha", "Codo bajo el hombro, cadera ni arriba ni abajo, respiración estable.", 5],
  ["Plancha lateral", "core", "intermedio", "peso corporal", "ambos", "plancha", "Cuerpo en línea, cadera elevada, 20-40 s por lado.", 5],
  ["Crunch abdominal", "core", "principiante", "peso corporal", "ambos", "crunch", "Despega los omóplatos sin tirar del cuello, exhalando al subir.", 5],
  ["Elevación de piernas", "core", "intermedio", "peso corporal", "ambos", "crunch", "Lumbres pegadas al suelo, baja sin tocar el suelo.", 6],
  ["Mountain climbers", "core", "intermedio", "peso corporal", "ambos", "mountain", "Cadera estable, rodillas al pecho en ritmo de sprint.", 9],
  ["Jump squat", "cardio", "avanzado", "peso corporal", "ambos", "salto", "Salto explosivo desde la sentadilla, aterrizaje silencioso.", 11],
  ["Burpee", "cardio", "avanzado", "peso corporal", "casa", "burpee", "Sentadilla, plancha, salto: un movimiento continuo y limpio.", 11],
  ["Saltos de tijera", "cardio", "principiante", "peso corporal", "casa", "salto", "Abre y cierra con suavidad, rodillas blandas, brazos activos.", 8],
  ["Bear crawl", "cardio", "intermedio", "peso corporal", "casa", "mountain", "Rodillas a 3 cm del suelo, avanza mano y pie contrarios.", 9],
  ["Fondos en silla", "tríceps", "intermedio", "silla", "casa", "dip", "Manos en el borde, codos hacia atrás, hombros sin encoger.", 7],
  ["Remo con banda", "espalda", "principiante", "banda elástica", "casa", "remo", "Ancla la banda al frente, codos pegados al cuerpo, retracción escapular.", 6],
  ["Estiramiento de isquiotibiales", "movilidad", "principiante", "peso corporal", "ambos", "estirar", "Pierna recta sobre el borde del sofá, inclina la cadera sin redondear.", 3],
  ["Gato-vaca", "movilidad", "principiante", "peso corporal", "ambos", "gato", "Alterna flexión y extensión de la columna, 10 repeticiones lentas.", 3],
  ["Respiración diafragmática", "movilidad", "principiante", "peso corporal", "ambos", "respirar", "4 segundos inspirando por nariz, 6 exhaling por boca, 2 minutos.", 2],

  // ——— Mancuernas (sirven en casa y en gimnasio) ———
  ["Press de hombro", "hombro", "intermedio", "mancuernas", "ambos", "press", "Mancuernas a la altura de oreja, sin arquear la espalda.", 7],
  ["Remo con mancuerna", "espalda", "principiante", "mancuernas", "ambos", "remo", "Torso inclinado, tira del codo hacia la cadera, aprieta 1 segundo arriba.", 7],
  ["Curl de bíceps", "bíceps", "principiante", "mancuernas", "ambos", "curl", "Codos fijos al costado, sube sin balancear el torso.", 5],

  // ——— Gimnasio: barra, máquinas y poleas ———
  ["Press de pecho con barra", "pecho", "intermedio", "barra", "gimnasio", "press", "Escápulas retraídas, barra al pecho bajo, empuje sin arquear la lumbar.", 8],
  ["Press de pecho en máquina", "pecho", "principiante", "máquina", "gimnasio", "maquina", "Ajusta el asiento a la altura del pecho; rango completo sin bloquear los codos.", 7],
  ["Aperturas en máquina (pec deck)", "pecho", "intermedio", "máquina", "gimnasio", "maquina", "Codos ligeramente flexionados, junta las manillas apretando el pecho 1 s.", 6],
  ["Press de hombro en máquina", "hombro", "principiante", "máquina", "gimnasio", "maquina", "Siempre por debajo de la línea de la oreja; no arquees la espalda.", 7],
  ["Jalón al pecho en polea", "espalda", "principiante", "polea", "gimnasio", "polea", "Tira del codo hacia abajo, pecho arriba, sin balancear el torso.", 7],
  ["Remo en polea baja", "espalda", "principiante", "polea", "gimnasio", "polea", "Espalda neutra, tira del ombligo hacia la cadera, retracción al final.", 7],
  ["Remo con barra", "espalda", "intermedio", "barra", "gimnasio", "remo", "Torso a 45°, barra al estómago, sin sacudir con la cadera.", 8],
  ["Face pull en polea", "espalda", "intermedio", "polea", "gimnasio", "polea", "Tira de la cuerda hacia la cara, pulgares hacia atrás, hombros abajo.", 5],
  ["Prensa de piernas", "pierna", "principiante", "máquina", "gimnasio", "prensa", "Pies a la anchura de hombros, baja hasta 90° sin despegar la zona lumbar.", 9],
  ["Extensión de cuádriceps", "pierna", "principiante", "máquina", "gimnasio", "maquina", "Sube hasta extender sin bloquear; 2 s arriba y 3 s bajando.", 6],
  ["curl femoral acostado", "pierna", "principiante", "máquina", "gimnasio", "maquina", "Talones al glúteo a ritmo controlado; no dejes que la cadera se despegue.", 6],
  ["Sentadilla con barra", "pierna", "avanzado", "barra", "gimnasio", "sentadilla", "Barra sobre trapecio, mirada al frente, rodillas siguiendo la punta del pie.", 10],
  ["Hip thrust con barra", "glúteo", "intermedio", "barra", "gimnasio", "puente", "Hombros en el banco, mentón hacia dentro, aprieta glúteos 2 s arriba.", 9],
  ["Peso muerto con barra", "pierna", "avanzado", "barra", "gimnasio", "peso_muerto", "Barra pegada a las piernas, espalda neutra, empuja el suelo con los pies.", 11],
  ["Curl de bíceps en polea", "bíceps", "principiante", "polea", "gimnasio", "curl", "Codos fijos al torso, movimiento lento sin balancear.", 5],
  ["Extensión de tríceps en polea", "tríceps", "principiante", "polea", "gimnasio", "polea", "Codos pegados al cuerpo, extiende del todo y vuelve lento.", 5],
  ["Elevación lateral con mancuernas", "hombro", "principiante", "mancuernas", "gimnasio", "press", "Hasta la línea del hombro, codos ligeramente flexionados, sin impulso.", 6],
  ["Abdominal en máquina", "core", "principiante", "máquina", "gimnasio", "crunch", "Rango corto y controlado; el trabajo lo hace el abdomen, no el brazo.", 5],
  ["Cinta de correr", "cardio", "principiante", "máquina", "gimnasio", "salto", "10 min a ritmo conversacional tras el bloque de fuerza.", 8],
];

type Tip = [string, string, string, string | null, string | null];

const TIPS: Tip[] = [
  ["Empieza más bajo de lo que crees", "La primera semana entra a un 60 % de tu capacidad. El objetivo es crear el hábito y la técnica, no agotarte. Cuando completes todas las series sin fatiga dos semanas seguidas, sube un nivel.", "Entrenamiento", null, null],
  ["El descanso es parte del ejercicio", "Duerme entre 7 y 9 horas: el músculo se construye durmiendo. Si duermen menos de 6 horas, tu rendimiento cae un 15-20 % al día siguiente.", "Recuperación", null, null],
  ["Proteína en cada comida", "Reparte 0,3-0,4 g de proteína por kilo de peso en cada comida. Mejor así que toda la cantidad de golpe: la síntesis muscular dura unas 3 horas.", "Nutrición", null, "ganar músculo"],
  ["Caminar también cuenta", "8.000 pasos al día aceleran la pérdida de grasa sin sumar fatiga. Camina 10 minutos tras cada comida: mejora la glucosa y la digestión.", "Nutrición", null, "perder grasa"],
  ["Registra el peso solo una vez por semana", "Pésate el mismo día, en ayunas y después de ir al baño. El peso diario varía hasta 1,5 kg por agua y sal; el promedio semanal es lo que importa.", "Mentalidad", null, "perder grasa"],
  ["La técnica antes que el número", "Si pierdes la postura, la serie ha terminado. Mejor 8 repeticiones limpias que 12 con la espalda redondeada: primero el patrón, después la carga.", "Entrenamiento", "principiante", null],
  ["Un minuto más de calentamiento", "Empieza con movilidad articular y 3 series progresivas. El 70 % de las molestias domésticas vienen de pasar del sofá al esfuerzo sin preparar.", "Recuperación", "principiante", null],
  ["Bebe antes de tener sed", "Con el 2 % de deshidratación el rendimiento cae. Tu objetivo diario está en la ficha: ten la botella siempre a la vista.", "Nutrición", null, null],
  ["Cambia una variable, no todo", "Cada semana modifica solo una cosa: series, descansos o carga. Si cambias tres a la vez nunca sabrás qué te hace mejorar.", "Entrenamiento", "intermedio", null],
  ["Los domingos también son entrenamiento", "Movilidad, caminata larga y respiración: activar el sistema parasimpático acelera la recuperación para la semana que viene.", "Recuperación", null, null],
  ["Cinta tu técnica", "Grábate una serie cada dos semanas desde el lateral. Lo que ves en pantalla corrige más rápido que cualquier indicación verbal.", "Entrenamiento", "avanzado", null],
  ["Come antes de entrenar", "Una comida ligera 60-90 minutos antes (carbohidrato + proteína) mejora las series finales. Si entrenas en ayunas, al menos hidrátate bien.", "Nutrición", null, null],

  // ——— Gimnasio ———
  ["Cómo elegir el peso en una máquina", "Haz la primera serie con un peso que te deje 3-4 repeticiones en reserva y anótalo. Si cerras la serie sin fatiga el último día de la semana, sube 2,5-5 kg. Nunca subas el peso a costa de la técnica.", "Gimnasio", "principiante", null],
  ["El orden correcto de tu sesión", "Calentamiento 5-7 min, primero los ejercicios multiarticulares (prensa, remo, press), después los aislamientos y, al final, cardio o core. Así llegas fresco a lo que más rinde.", "Gimnasio", null, null],
  ["Etiqueta del gimnasio", "Toalla en el banco, ajusta la máquina y devuelve los discos, deja el peso como lo encontraste, comparte el banco en las horas punta y usa un temporizador de descanso en lugar del móvil.", "Gimnasio", null, null],
  ["Dolor articular no es dolor muscular", "Molestia muscular sostenida y difusa está bien; dolor agudo en articulación, tendón o zona lumbar no. Para y cambia el rango o el ejercicio: sin entrenador delante, tú eres el primer vigilante.", "Gimnasio", null, null],
];

export async function seedDemo(database: DbExecutor = db, options: { reset?: boolean; quiet?: boolean } = {}) {
  const { reset = false, quiet = false } = options;
  const log = (...args: unknown[]) => { if (!quiet) console.log(...args); };
  log("· Sincronizando catálogo de ejercicios…");
  const existingCatalog = await database.select({ id: t.exercises.id, name: t.exercises.name })
    .from(t.exercises).where(isNull(t.exercises.userId));
  const names = new Set(existingCatalog.map((exercise) => exercise.name));
  const missing = CATALOG.filter(([name]) => !names.has(name));
  if (missing.length) await database.insert(t.exercises).values(missing.map(([name, muscle, level, equipment, location, pictogram, description, kcalMin]) => ({
    userId: null, name, muscle, level, equipment, location, pictogram, description, kcalMin, custom: false,
  })));
  log(`  + ${missing.length} ejercicios nuevos`);

  const existingTips = await database.select({ title: t.tips.title }).from(t.tips);
  const tipTitles = new Set(existingTips.map((tip) => tip.title));
  const missingTips = TIPS.filter(([title]) => !tipTitles.has(title));
  if (missingTips.length) await database.insert(t.tips).values(missingTips.map(([title, body, category, level, goal]) => ({ title, body, category, level, goal })));
  log(`  + ${missingTips.length} consejos nuevos`);

  log("· Preparando usuario demo…");
  const email = "demo@atlas.fit";
  const found = await database.select().from(t.users).where(eq(t.users.email, email)).limit(1);
  let user = found[0];
  const demoData = {
    passwordHash: hash("demo1234"),
    role: "user",
    isVip: true,
    sex: "hombre",
    age: 34,
    heightCm: 176,
    weightKg: 84.5,
    level: "intermedio",
    goal: "perder grasa",
    activity: "moderado",
    diet: "omnivora",
    location: "ambos",
    equipment: ["peso corporal", "mancuernas", "banda elástica", "silla"],
    measurements: { cintura: 92, cadera: 100, brazo: 34, muslo: 56 },
    readTips: [],
    notifyEnabled: true,
    notifyHour: 8,
    soundEnabled: true,
  };

  if (user && reset) {
    await database.delete(t.routines).where(eq(t.routines.userId, user.id));
    await database.delete(t.meals).where(eq(t.meals.userId, user.id));
    await database.delete(t.checkins).where(eq(t.checkins.userId, user.id));
    await database.delete(t.logs).where(eq(t.logs.userId, user.id));
    const updatedRows = await database.update(t.users).set(demoData).where(eq(t.users.id, user.id)).returning();
    user = updatedRows[0];
  } else if (!user) {
    const insertedRows = await database
      .insert(t.users)
      .values({
        name: "Marcos Álvarez",
        email,
        ...demoData,
      })
      .returning();
    user = insertedRows[0];
  }

  const hasRoutines = await database.select({ id: t.routines.id }).from(t.routines).where(eq(t.routines.userId, user.id)).limit(1);
  const hasMeals = await database.select({ id: t.meals.id }).from(t.meals).where(eq(t.meals.userId, user.id)).limit(1);
  const hasCheckins = await database.select({ id: t.checkins.id }).from(t.checkins).where(eq(t.checkins.userId, user.id)).limit(1);
  if (!hasRoutines.length) await generateStarterPlan(user, database);
  if (!hasMeals.length) await generateStarterMeals(user, database);
  if (hasCheckins.length) {
    log("✓ Datos demo conservados.");
    return;
  }
  log("· Generando historial del demo…");

  // Historial de check-ins: 6 semanas de progreso realista.
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  const monday = new Date(base);
  const dow = base.getDay();
  monday.setDate(base.getDate() - (dow === 0 ? 6 : dow - 1));
  const history: Array<{ weeksAgo: number; weight: number; waist: number; energy: number; sleep: number; notes: string }> = [
    { weeksAgo: 5, weight: 86.8, waist: 96, energy: 3, sleep: 3, notes: "Primera semana. Costó empezar, pero salí los tres días." },
    { weeksAgo: 4, weight: 86.1, waist: 95, energy: 3, sleep: 4, notes: "Mejor descanso. Añadí una serie extra en pierna." },
    { weeksAgo: 3, weight: 85.6, waist: 94, energy: 4, sleep: 4, notes: "Cintura bajando; siento la plancha más estable." },
    { weeksAgo: 2, weight: 85.0, waist: 93, energy: 4, sleep: 4, notes: "Subí el ritmo de las zancadas, sin molestias." },
    { weeksAgo: 1, weight: 84.7, waist: 92.5, energy: 4, sleep: 5, notes: "Buenas sensaciones, cintura de 92,5." },
    { weeksAgo: 0, weight: 84.5, waist: 92, energy: 5, sleep: 5, notes: "Ritmo sostenido. Objetivo: 82 kg en 6 semanas." },
  ];
  for (const h of history) {
    const d = new Date(monday);
    d.setDate(monday.getDate() - h.weeksAgo * 7);
    const iso = d.toISOString().slice(0, 10);
    await database.insert(t.checkins).values({
      userId: user.id,
      weekStart: iso,
      weightKg: h.weight,
      waist: h.waist,
      hip: 100 - (5 - h.weeksAgo) * 0.6,
      arm: 33.5 + (5 - h.weeksAgo) * 0.15,
      thigh: 56,
      energy: h.energy,
      sleep: h.sleep,
      notes: h.notes,
    });
  }

  // Sesiones de las últimas 3 semanas (la última, hoy).
  const routineRows = await database.select().from(t.routines).where(eq(t.routines.userId, user.id));
  const pattern = [0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0]; // 1 = sesión hecha
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    if (!pattern[13 - i]) continue;
    const r = routineRows[(13 - i) % Math.max(1, routineRows.length)];
    if (!r) continue;
    await database.insert(t.logs).values({
      userId: user.id,
      routineId: r.id,
      routineName: r.name,
      date: iso,
      durationMin: r.durationMin + ((13 - i) % 3) * 3,
      kcal: Math.round(r.durationMin * 8 * (user.weightKg / 70)),
      completed: true,
      exercises: r.exercises.slice(0, 3).map((e) => ({ name: e.name, sets: e.sets, reps: e.reps })),
    });
  }

  log("· Publicaciones del panel…");
  const existingPosts = await database.select({ id: t.posts.id }).from(t.posts).limit(1);
  if (existingPosts.length === 0) {
    const seedPosts: Array<typeof t.posts.$inferInsert> = [
      {
        authorId: user.id,
        title: "Cómo estructurar tu primera semana",
        body: "Lunes, miércoles y viernes: fuerza. Martes y sábado: movilidad o caminata larga. Entre sesiones, 48 h para el mismo grupo muscular. La primera semana entra al 60 % de tu capacidad: el objetivo es el hábito, no el agotamiento. Cuando completes todas las series sin fatiga dos semanas seguidas, sube carga o repeticiones.",
        kind: "texto",
        visibility: "publica",
        pinned: true,
        sourceName: "Organización Mundial de la Salud · Actividad física",
        sourceUrl: "https://www.who.int/es/news-room/fact-sheets/detail/physical-activity",
      },
      {
        authorId: user.id,
        title: "El plato del post-entreno",
        body: "Mitad del plato en verdura, un cuarto de proteína y un cuarto de hidrato. Aceite de oliva virgen extra como grasa principal. En las dos horas siguientes al entreno conviene una comida con carbohidrato de rápida absorción y 0,3 g de proteína por kilo.",
        kind: "imagen",
        mediaUrl: "/images/comida.jpg",
        visibility: "publica",
        sourceName: "Harvard T.H. Chan · Healthy Eating Plate",
        sourceUrl: "https://www.hsph.harvard.edu/nutritionsource/healthy-eating-plate/",
      },
      {
        authorId: user.id,
        title: "Vuelta a la calma: respira con el audio",
        body: "Cuatro rondas de respiración diafragmática tras la sesión. Inhala 4 segundos por la nariz, exhala 6 por la boca. Baja las pulsaciones y prepara la recuperación.",
        kind: "audio",
        audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
        visibility: "publica",
      },
      {
        authorId: user.id,
        title: "Rutina guiada de 20 minutos para principiantes",
        body: "Vídeo de referencia para quienes empiezan sin material: ejercicios básicos en casa, paso a paso y a ritmo tranquilo. Guárdalo para los días en los que no sepas por dónde empezar.",
        kind: "video",
        youtubeUrl: "https://www.youtube.com/watch?v=8I17t1Sl9C4",
        visibility: "vip",
        sourceName: "Canal de fitness en YouTube",
        sourceUrl: "https://www.youtube.com/watch?v=8I17t1Sl9C4",
      },
      {
        authorId: user.id,
        title: "Cronómetro de descanso de 90 segundos",
        body: "Úsalo en el móvil entre series: 90 s para ejercicios multiarticulares y 60 s para aislamientos. El pitido final te avisa de que toca la siguiente serie.",
        kind: "cronometro",
        timerSeconds: 90,
        visibility: "vip",
      },
      {
        authorId: user.id,
        title: "Tu kit mínimo de casa",
        body: "Con una pareja de mancuernas, una banda elástica, una silla estable y un suelo con espacio tienes material para doce semanas de plan. Lo importante no es el equipamiento: es no fallar a la sesión.",
        kind: "imagen",
        mediaUrl: "/images/equipo.jpg",
        visibility: "vip",
      },
    ];
    await database.insert(t.posts).values(seedPosts);
    log(`  + ${seedPosts.length} publicaciones`);
  } else {
    log("  · publicaciones ya presentes");
  }

  log("✓ Semilla lista. Acceso: demo@atlas.fit / demo1234");
}

if (require.main === module) {
  seedDemo(db, { reset: process.argv.includes("--reset-demo") })
    .then(() => process.exit(0))
    .catch(() => {
      console.error("No se pudo preparar la demo. Revisa DATABASE_URL y los permisos de la base.");
      process.exit(1);
    });
}
