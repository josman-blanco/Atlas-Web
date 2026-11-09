"use client";

import Link from "next/link";

export default function AdminError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-5 py-20">
      <span className="label text-verm">ATLAS · ADMINISTRACIÓN</span>
      <h1 className="mt-5 text-3xl">No se pudo abrir el panel</h1>
      <p className="mt-4 text-warm">Comprueba la conexión con la base de datos y vuelve a intentarlo. Tus datos no se han borrado.</p>
      <div className="mt-7 flex gap-3">
        <button onClick={reset} className="h-12 bg-verm px-6 font-bold uppercase text-white">Reintentar</button>
        <Link href="/api/health" className="inline-flex h-12 items-center border border-ink px-5 font-semibold">Diagnóstico</Link>
      </div>
    </main>
  );
}
