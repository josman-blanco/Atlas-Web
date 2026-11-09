type PgError = { code?: string; message?: string; cause?: PgError };

/** Nunca devolver SQL, parámetros, credenciales o trazas al navegador. */
export function explainError(error: unknown): string {
  let current = error as PgError | undefined;
  const codes = new Set<string>();
  let text = "";
  for (let depth = 0; current && depth < 6; depth++) {
    if (current.code) codes.add(current.code);
    text += ` ${current.message ?? ""}`;
    current = current.cause;
  }
  if (codes.has("42P01") || codes.has("42703") || /relation .* does not exist|column .* does not exist/i.test(text)) {
    return "La base de datos no está inicializada correctamente. Vuelve a abrir /admin para reparar el esquema. Si persiste, revisa los registros de Vercel y vuelve a desplegar la última versión.";
  }
  if (codes.has("28P01") || codes.has("28000") || /password authentication|no pg_hba.conf entry/i.test(text)) {
    return "El servidor no puede autenticarse en PostgreSQL. Revisa DATABASE_URL en Vercel para Production y vuelve a desplegar.";
  }
  if (codes.has("3D000") || /database .* does not exist/i.test(text)) {
    return "La base de datos indicada no existe. Revisa el nombre de la base en DATABASE_URL de Vercel.";
  }
  if (/certificate|self.signed|SSL connection|required/i.test(text)) {
    return "No se pudo verificar la conexión segura con PostgreSQL. Usa la URL completa de Neon con sslmode=verify-full. Si tu proveedor usa una CA privada, configura DATABASE_SSL_CA.";
  }
  if (codes.has("53300") || /too many clients|remaining connection slots/i.test(text)) {
    return "El proveedor de PostgreSQL ha alcanzado su límite de conexiones. Espera un momento y vuelve a intentarlo.";
  }
  if (/ENOTFOUND|EAI_AGAIN|getaddrinfo|ECONNREFUSED|ETIMEDOUT|timeout|terminating connection/i.test(text)) {
    return "No se pudo conectar con PostgreSQL. Comprueba que la base esté activa y que DATABASE_URL use el host accesible desde Vercel (pooler en Neon).";
  }
  if (/Failed query|permission denied|insufficient privilege/i.test(text)) {
    return "La base de datos rechazó una operación. Comprueba que DATABASE_URL pertenezca al propietario de la base y que tenga permisos para crear tablas.";
  }
  // Los mensajes de validación de la aplicación sí son públicos.
  if (error instanceof Error && !/Failed query/i.test(error.message) && !current?.code) {
    return error.message;
  }
  return "No se pudo completar la operación. Inténtalo de nuevo.";
}

export function errorMessage(error: unknown): string {
  return explainError(error);
}
