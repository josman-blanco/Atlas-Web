import type { ConnectionOptions } from "node:tls";

/** Normaliza los modos ambiguos de pg SIN reducir la seguridad de TLS. */
export function postgresConnection(raw: string, ca?: string) {
  const url = new URL(raw);
  const mode = (url.searchParams.get("sslmode") ?? url.searchParams.get("ssl") ?? "").toLowerCase();
  const local = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(url.hostname);
  const usesCertificateFiles = ["sslrootcert", "sslcert", "sslkey"].some((key) => url.searchParams.has(key));
  let ssl: ConnectionOptions | false = false;

  if (mode === "disable" || (!mode && local && !ca)) {
    ssl = false;
  } else if (mode === "no-verify") {
    // Solo si se solicita explícitamente una conexión sin verificar.
    ssl = { rejectUnauthorized: false };
  } else {
    // require/prefer/verify-ca conservan el comportamiento seguro actual de pg.
    // La CA personalizada permite certificados privados sin desactivar TLS.
    ssl = { rejectUnauthorized: true, ...(ca ? { ca: ca.replace(/\\n/g, "\n") } : {}) };
  }

  if (!usesCertificateFiles) {
    // pg da prioridad a estos parámetros sobre el objeto ssl. Retirarlos evita
    // conflictos y el aviso de pg-connection-string sobre futuros cambios.
    for (const key of ["sslmode", "uselibpqcompat", "ssl"]) url.searchParams.delete(key);
  }
  const max = Number(process.env.DB_MAX_CONNECTIONS || 5);
  return {
    connectionString: url.toString(),
    ...(ssl ? { ssl } : {}),
    max: Number.isFinite(max) ? Math.min(20, Math.max(1, max)) : 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
    statement_timeout: 20_000,
    allowExitOnIdle: true,
  };
}
