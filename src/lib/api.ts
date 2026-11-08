/** Cliente de API compartido: errores en español y JSON automático. */
export async function apiFetch<T = unknown>(
  path: string,
  init?: RequestInit & { json?: unknown },
): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (init?.json !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(path, {
    ...init,
    headers: { ...headers, ...(init?.headers as Record<string, string>) },
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
    cache: "no-store",
  });
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    data = {};
  }
  if (!res.ok) {
    throw new Error(typeof data.error === "string" ? data.error : "No se pudo completar la operación.");
  }
  return data as T;
}

export function message(err: unknown): string {
  const raw = err instanceof Error ? err.message : typeof err === "string" ? err : "";
  if (!raw) return "No se pudo completar la operación.";
  if (raw.includes("Failed query")) {
    return `${raw} — No se pudo consultar la base de datos: revisa DATABASE_URL (debe ser la de producción) y aplica el esquema con \`npx drizzle-kit push\`.`;
  }
  return raw;
}
