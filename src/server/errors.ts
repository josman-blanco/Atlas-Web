/**
 * Los errores de Drizzle llegan como "Failed query: …" sin la causa real
 * (SSL, tabla ausente, credenciales…). Aquí los desenterramos.
 */
export function errorMessage(err: unknown): string {
  if (err && typeof err === "object") {
    const e = err as { message?: string; cause?: { message?: string; code?: string; detail?: string } };
    const parts: string[] = [];
    if (e.cause?.message) parts.push(e.cause.message);
    if (e.cause?.code) parts.push(`[${e.cause.code}]`);
    if (e.cause?.detail) parts.push(e.cause.detail);
    if (parts.length) return `${e.message ?? "Error de base de datos"} → ${parts.join(" ")}`;
    if (e.message) return e.message;
  }
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  return "Error inesperado.";
}

/** Traduce los códigos de Postgres a instrucciones accionables en español. */
export function explainError(err: unknown): string {
  const message = errorMessage(err);
  if (message.includes("42P01") || message.includes("does not exist")) {
    return `${message} → Falta el esquema en la base de datos: ejecuta \`npx drizzle-kit push\` contra DATABASE_URL (o importa el esquema) y vuelve a desplegar.`;
  }
  if (message.includes("28P01") || message.includes("password authentication")) {
    return `${message} → Credenciales incorrectas: revisa DATABASE_URL en las variables de entorno.`;
  }
  if (message.includes("ENOTFOUND") || message.includes("getaddrinfo") || message.includes("timeout")) {
    return `${message} → No se llega al servidor de base de datos: revisa el host y si la IP está permitida (allowlist).`;
  }
  if (message.includes("SSL") || message.includes("ssl") || message.includes("certificate")) {
    return `${message} → El servidor exige TLS; la conexión ya fuerza ssl, revisa el parámetro sslmode de DATABASE_URL.`;
  }
  return message;
}
