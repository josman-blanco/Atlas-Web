"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, message } from "@/lib/api";
import { Button, Field, Input, Toast } from "@/components/ui";
import Pictogram from "@/components/Pictogram";

function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function destination() {
    const next = new URLSearchParams(window.location.search).get("next");
    return next && /^\/(admin|app)(\/[a-z0-9-]+)*\/?$/i.test(next) ? next : "/app";
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiFetch("/api/auth/login", { method: "POST", json: { email, password } });
      router.replace(destination());
      router.refresh();
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  }

  async function demo() {
    setBusy(true);
    setError("");
    try {
      await apiFetch("/api/auth/login", { method: "POST", json: { email: "demo@atlas.fit", password: "demo1234" } });
      router.replace(destination());
      router.refresh();
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-ink lg:block">
        <img src="/images/equipo.jpg" alt="Equipamiento de entrenamiento en casa" className="h-full w-full object-cover opacity-75" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-transparent" />
        <div className="absolute bottom-0 left-0 p-10 text-paper">
          <Pictogram name="remo" className="h-24 w-24 text-verm" width={8} />
          <h1 className="mt-6 text-[clamp(2rem,3.2vw,3rem)]">
            Vuelve a tu
            <br />
            ficha de entreno
          </h1>
          <p className="mt-3 max-w-sm text-paper/70">
            Tus rutinas, tu plan de comidas y tu progreso te esperan exactamente donde los dejaste.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <Link href="/" className="font-display text-[20px]">ATLAS</Link>
          <span className="tnum ml-3 text-[12px] text-verm">/ acceso</span>
          <h2 className="mt-8 text-[clamp(1.75rem,5vw,2.5rem)]">Iniciar sesión</h2>
          <p className="mt-2 text-[15px] text-warm">Entra con tu correo o prueba la cuenta de demostración.</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <Field label="Correo electrónico">
              <Input
                type="email"
                autoComplete="email"
                required
                placeholder="tu@correo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field label="Contraseña">
              <Input
                type="password"
                autoComplete="current-password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            {error ? <Toast kind="error">{error}</Toast> : null}
            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              {busy ? "Entrando…" : "Entrar"}
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-rule" />
            <span className="label text-warm">o</span>
            <span className="h-px flex-1 bg-rule" />
          </div>

          <Button variant="outline" size="lg" className="w-full" onClick={demo} disabled={busy}>
            Entrar con la demo (demo@atlas.fit)
          </Button>

          <p className="mt-8 text-[15px] text-warm">
            ¿Todavía no tienes cuenta?{" "}
            <Link href="/registro" className="font-semibold text-verm underline underline-offset-4">
              Crea tu ficha
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return <LoginForm />;
}
