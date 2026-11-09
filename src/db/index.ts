import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { postgresConnection } from "./connection";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL no está configurada en el entorno del servidor.");
}
const globalForDb = globalThis as typeof globalThis & { __atlasPool?: Pool };
export const pool = globalForDb.__atlasPool ?? new Pool(postgresConnection(databaseUrl, process.env.DATABASE_SSL_CA));
if (!globalForDb.__atlasPool) {
  globalForDb.__atlasPool = pool;
  pool.on("error", () => {
    // No registrar la URL ni las credenciales de la conexión.
    console.error("[db] Se ha cerrado una conexión inactiva. Se reintentará en la próxima consulta.");
  });
}
export const db = drizzle(pool);
export type Database = typeof db;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
export type DbExecutor = Database | Transaction;
