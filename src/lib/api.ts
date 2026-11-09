/** Cliente de API: mensajes breves y seguros, sin SQL ni credenciales. */
export async function apiFetch<T = unknown>(
  path: string,
  init?: RequestInit & { json?: unknown },
): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (init?.json !== undefined) headers["Content-Type"] = "application/json";
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      headers: { ...headers, ...(init?.headers as Record<string, string>) },
      body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
      cache: "no-store",
    });
  } catch {
    throw new Error("No hay conexión con el servidor. Comprueba tu conexión e inténtalo de nuevo.");
  }
  let data: Record<string, unknown> = {};
  try { data = await res.json(); } catch { /* respuesta de infraestructura sin JSON */ }
  if (!res.ok) {
    const text = typeof data.error === "string" ? data.error : "";
    throw new Error(text && !/Failed query|postgresql:\/\//i.test(text)
      ? text
      : res.status === 401 ? "Inicia sesión para continuar."
      : res.status === 403 ? "No tienes permisos para esta operación."
      : "El servidor no pudo completar la operación. Inténtalo de nuevo.");
  }
  return data as T;
}

export function message(err: unknown): string {
  const raw = err instanceof Error ? err.message : typeof err === "string" ? err : "";
  if (!raw || /Failed query|postgresql:\/\/|password_hash/i.test(raw)) {
    return "No se pudo completar la operación. Inténtalo de nuevo o revisa la conexión con la base de datos.";
  }
  return raw;
}
