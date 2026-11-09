"use client";

import { useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { apiFetch, message } from "@/lib/api";
import { Button, Field, Input, Spinner, Toast } from "@/components/ui";

export default function AdminSetup({ configured }: { configured: boolean }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", setupKey: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key: keyof typeof form, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiFetch("/api/admin/setup", { method: "POST", json: form });
      window.location.assign("/admin");
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-5 py-12 lg:grid-cols-2 sm:px-8">
      <section>
        <Link href="/" className="font-display text-xl">ATLAS</Link>
        <div className="mt-12 flex items-center gap-3 text-verm"><ShieldCheck size={22} /><span className="label">Configuración inicial segura</span></div>
        <h1 className="mt-5 text-[clamp(2.3rem,6vw,4rem)]">Activa tu panel de administración</h1>
        <p className="mt-5 max-w-lg text-warm">La base de datos está preparada. Falta crear la primera cuenta de administrador. La cuenta demo nunca recibe estos permisos.</p>
        <ol className="mt-8 space-y-5 text-[15px]">
          <li className="flex gap-4"><span className="tnum text-verm">01</span><span>En Vercel, abre <strong>Settings → Environment Variables</strong>.</span></li>
          <li className="flex gap-4"><span className="tnum text-verm">02</span><span>Añade <strong>ADMIN_SETUP_KEY</strong> para <strong>Production</strong>, con un valor privado y aleatorio de al menos 16 caracteres.</span></li>
          <li className="flex gap-4"><span className="tnum text-verm">03</span><span>Vuelve a desplegar y completa este formulario con esa clave. Solo puede utilizarse mientras no exista un administrador.</span></li>
        </ol>
        <p className="mt-7 border-l-2 border-ochre pl-4 text-[13px] text-warm">No compartas la clave. No se incluye en el código ni se envía al navegador. Si ya tienes cuenta, usa tu correo y contraseña actuales; no se restablecen ni se borran tus datos.</p>
      </section>
      <section className="border border-rule bg-paper-2 p-6 sm:p-8">
        <span className="label text-warm">Propietario de la aplicación</span>
        <h2 className="mt-3 text-2xl">Crear administrador</h2>
        {!configured ? (
          <div className="mt-6"><Toast kind="error">Falta ADMIN_SETUP_KEY en el entorno de Production. Añádela en Vercel y vuelve a desplegar.</Toast></div>
        ) : null}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <Field label="Nombre"><Input required minLength={2} maxLength={120} autoComplete="name" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Tu nombre" /></Field>
          <Field label="Correo electrónico"><Input required type="email" autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="tu@correo.com" /></Field>
          <Field label="Contraseña" hint="Nueva cuenta: mínimo 10 caracteres. Cuenta existente: tu contraseña actual."><Input required type="password" autoComplete="current-password" value={form.password} onChange={(e) => set("password", e.target.value)} /></Field>
          <Field label="Clave de configuración"><Input required type="password" autoComplete="off" value={form.setupKey} onChange={(e) => set("setupKey", e.target.value)} placeholder="Valor de ADMIN_SETUP_KEY" /></Field>
          {error ? <Toast kind="error">{error}</Toast> : null}
          <Button type="submit" variant="verm" size="lg" className="w-full" disabled={busy || !configured}>
            {busy ? <Spinner className="h-4 w-4" /> : <ShieldCheck size={17} />}
            {busy ? "Activando…" : "Activar administrador"}
          </Button>
        </form>
        <Link href="/login?next=%2Fadmin" className="label mt-6 inline-block text-warm hover:text-verm">¿Ya eres administrador? Inicia sesión →</Link>
      </section>
    </main>
  );
}
