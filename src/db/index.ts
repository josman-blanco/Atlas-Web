import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL is required. Configúralo en las variables de entorno de Vercel (Neon, Supabase, Vercel Postgres…).",
  );
}

/** Detecta si el servidor exige TLS (casi todos los servicios gestionados). */
function wantsSsl(url: string): boolean {
  let host = "";
  let sslmode = "";
  try {
    const parsed = new URL(url);
    host = parsed.hostname;
    sslmode = (parsed.searchParams.get("sslmode") ?? "").toLowerCase();
  } catch {
    return false;
  }
  const local = ["localhost", "127.0.0.1", "::1", ""].includes(host);
  if (sslmode === "disable") return false;
  if (sslmode === "allow") return true;
  if (sslmode) return true; // prefer / require / verify-ca / verify-full
  // Sin sslmode explícito: TLS en servicios remotos, no en la base local.
  return !local;
}

const ssl = wantsSsl(databaseUrl);

const globalForDb = globalThis as typeof globalThis & {
  __atlasPool?: Pool;
};

export const pool =
  globalForDb.__atlasPool ??
  new Pool({
    connectionString: databaseUrl,
    // En Vercel (serverless) una sola conexión evita agotar el pool del proveedor.
    max: Number(process.env.DB_MAX_CONNECTIONS ?? 1),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 15_000,
    statement_timeout: 20_000,
    allowExitOnIdle: true,
    ...(ssl ? { ssl: { rejectUnauthorized: false } } : {}),
  });

if (!globalForDb.__atlasPool) {
  globalForDb.__atlasPool = pool;
  pool.on("error", (err) => {
    console.error("[db] error de conexión inactiva:", err.message);
  });
  console.log(`[db] conectando a ${safeHost(databaseUrl)} · ssl=${ssl ? "on" : "off"}`);
}

function safeHost(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return "DATABASE_URL inválido";
  }
}

export const db = drizzle(pool);
