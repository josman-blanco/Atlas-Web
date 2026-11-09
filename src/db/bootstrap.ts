import { sql } from "drizzle-orm";
import { db } from "./index";
import { SCHEMA_STATEMENTS } from "./schema-sql";
import { seedDemo } from "./seed";

const globalSchema = globalThis as typeof globalThis & { __atlasSchemaReady?: Promise<void> };

async function initializeDatabase() {
  await db.transaction(async (tx) => {
    // Una sola inicialización entre todas las funciones/instancias de Vercel.
    await tx.execute(sql`SET LOCAL lock_timeout = '10s'`);
    await tx.execute(sql`SELECT pg_advisory_xact_lock(74210831)`);
    for (const statement of SCHEMA_STATEMENTS) await tx.execute(sql.raw(statement));

    // Compatibilidad con despliegues que ya tenían una versión parcial.
    await tx.execute(sql.raw(`
      ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "role" varchar(20) DEFAULT 'user' NOT NULL;
      ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "is_vip" boolean DEFAULT false NOT NULL;
      ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "location" varchar(20) DEFAULT 'casa' NOT NULL;
      ALTER TABLE "exercises" ADD COLUMN IF NOT EXISTS "location" varchar(20) DEFAULT 'ambos' NOT NULL;
      ALTER TABLE "routines" ADD COLUMN IF NOT EXISTS "location" varchar(20) DEFAULT 'casa' NOT NULL;
    `));

    if (process.env.ATLAS_SEED_DEMO !== "false") {
      // No reinicia una demo existente. Nunca concede rol de administrador.
      await seedDemo(tx, { quiet: true, reset: false });
    }
  }, { isolationLevel: "read committed" });
}

/** Se ejecuta antes de consultar datos; no lee archivos en tiempo de ejecución. */
export function ensureDatabase(): Promise<void> {
  if (!globalSchema.__atlasSchemaReady) {
    globalSchema.__atlasSchemaReady = initializeDatabase().catch((error: unknown) => {
      globalSchema.__atlasSchemaReady = undefined;
      // El detalle queda solo en logs del servidor, nunca en la respuesta HTTP.
      console.error("[db] No se pudo inicializar el esquema.", error);
      throw error;
    });
  }
  return globalSchema.__atlasSchemaReady;
}
