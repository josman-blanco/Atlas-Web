"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, LogOut, WifiOff } from "lucide-react";
import { apiFetch, message } from "@/lib/api";
import { ACTIVITIES, EQUIPMENT, GOALS, LEVELS } from "@/lib/fitness";
import { setSoundEnabled } from "@/lib/sound";
import { Badge, Button, Field, Input, Select, Spinner, Toast, cx } from "@/components/ui";

type Me = {
  name: string;
  email: string;
  sex: string;
  age: number;
  heightCm: number;
  weightKg: number;
  level: string;
  goal: string;
  activity: string;
  diet: string;
  location: string;
  equipment: string[];
  notifyEnabled: boolean;
  notifyHour: number;
  soundEnabled: boolean;
};

const DIETS = ["omnivora", "vegetariana", "vegana", "pescovegetariana"];

export default function SettingsClient({ me }: { me: Me }) {
  const router = useRouter();
  const [form, setForm] = useState<Me>(me);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | "unsupported">("default");

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("Notification" in window)) setNotifPerm("unsupported");
    else setNotifPerm(Notification.permission);
    setSoundEnabled(me.soundEnabled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const notify = (kind: "ok" | "error", text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 4000);
  };

  async function save(extra: Partial<Me> = {}) {
    setBusy(true);
    const payload: Record<string, unknown> = { ...form, ...extra };
    if (password) payload.password = password;
    try {
      await apiFetch("/api/auth/me", { method: "PATCH", json: payload });
      setPassword("");
      notify("ok", "Ficha actualizada. Tu plan se recalculará con estos datos.");
      router.refresh();
    } catch (err) {
      notify("error", message(err));
    } finally {
      setBusy(false);
    }
  }

  async function toggleNotifications() {
    const next = !form.notifyEnabled;
    if (next) {
      if (!("Notification" in window)) {
        notify("error", "Este navegador no admite notificaciones.");
        return;
      }
      const perm = await Notification.requestPermission();
      setNotifPerm(perm);
      if (perm !== "granted") {
        notify("error", "Has bloqueado las notificaciones en el navegador.");
        return;
      }
      window.localStorage.setItem("atlas_notify", "1");
      window.localStorage.setItem("atlas_notify_hour", String(form.notifyHour));
      window.dispatchEvent(new Event("atlas-notify-changed"));
      notify("ok", `Recordatorio diario activado a las ${String(form.notifyHour).padStart(2, "0")}:00.`);
    } else {
      window.localStorage.setItem("atlas_notify", "0");
      window.dispatchEvent(new Event("atlas-notify-changed"));
      notify("ok", "Recordatorio desactivado.");
    }
    setForm({ ...form, notifyEnabled: next });
    try {
      await apiFetch("/api/auth/me", { method: "PATCH", json: { notifyEnabled: next } });
      router.refresh();
    } catch {
      /* el estado local ya refleja la preferencia */
    }
  }

  function testNotification() {
    if (!("Notification" in window) || Notification.permission !== "granted") {
      notify("error", "Activa primero las notificaciones.");
      return;
    }
    new Notification("ATLAS · Sesión de hoy", {
      body: "Tu rutina te espera: 35 minutos para mantener la racha. ¡Vamos a por ella!",
      icon: "/icon.svg",
      tag: "atlas-test",
    });
    notify("ok", "Aviso de prueba enviado.");
  }

  function toggleSound() {
    const next = !form.soundEnabled;
    setSoundEnabled(next);
    window.localStorage.setItem("atlas_sound", next ? "1" : "0");
    setForm({ ...form, soundEnabled: next });
    void apiFetch("/api/auth/me", { method: "PATCH", json: { soundEnabled: next } }).catch(() => undefined);
  }

  async function logout() {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } finally {
      window.location.href = "/login";
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      <div className="rule-b flex flex-wrap items-end justify-between gap-4 pb-4">
        <div className="flex items-start gap-4">
          <span className="tnum mt-1.5 text-[13px] text-verm">10</span>
          <div>
            <h1 className="text-[clamp(1.75rem,5vw,2.75rem)]">Ajustes</h1>
            <p className="mt-2 max-w-xl text-[15px] text-warm">
              Tu ficha personal, preferencias de aviso y sonido. Los cambios recalculan el plan al momento.
            </p>
          </div>
        </div>
        <Badge tone="neutral">{me.email}</Badge>
      </div>

      {toast ? (
        <div className="mt-4">
          <Toast kind={toast.kind}>{toast.text}</Toast>
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Ficha corporal */}
        <section className="border border-rule bg-paper-2">
          <div className="rule-b flex items-center justify-between px-5 py-3">
            <h2 className="text-[18px]">Ficha corporal</h2>
            <span className="tnum text-[12px] text-verm">01</span>
          </div>
          <div className="space-y-4 p-5">
            <Field label="Nombre">
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Sexo">
                <Select value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value })}>
                  {["hombre", "mujer", "otro"].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Edad">
                <Input type="number" className="tnum" value={form.age} onChange={(e) => setForm({ ...form, age: Number(e.target.value) })} />
              </Field>
              <Field label="Altura (cm)">
                <Input type="number" className="tnum" value={form.heightCm} onChange={(e) => setForm({ ...form, heightCm: Number(e.target.value) })} />
              </Field>
            </div>
            <Field label="Peso actual (kg)" hint="Actualízalo también en tu check-in semanal.">
              <Input type="number" step="0.1" className="tnum" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: Number(e.target.value) })} />
            </Field>
            <Field label="Contraseña nueva" hint="Déjalo en blanco para no cambiarla.">
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••" />
            </Field>
          </div>
        </section>

        {/* Objetivo y nivel */}
        <section className="border border-rule bg-paper-2">
          <div className="rule-b flex items-center justify-between px-5 py-3">
            <h2 className="text-[18px]">Objetivo y nivel</h2>
            <span className="tnum text-[12px] text-verm">02</span>
          </div>
          <div className="space-y-4 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nivel">
                <Select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
                  {LEVELS.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Objetivo">
                <Select value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })}>
                  {GOALS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Actividad diaria">
                <Select value={form.activity} onChange={(e) => setForm({ ...form, activity: e.target.value })}>
                  {ACTIVITIES.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Alimentación">
                <Select value={form.diet} onChange={(e) => setForm({ ...form, diet: e.target.value })}>
                  {DIETS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </Select>
              </Field>
              <Field
                label="Dónde entrenas"
                hint="Al cambiarlo se regeneran las rutinas con el material adecuado."
                className="sm:col-span-2"
              >
                <Select value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}>
                  <option value="casa">En casa</option>
                  <option value="gimnasio">En gimnasio</option>
                  <option value="ambos">Los dos sitios</option>
                </Select>
              </Field>
            </div>
            <div>
              <span className="label text-warm">Equipamiento</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {EQUIPMENT.map((eq) => {
                  const on = form.equipment.includes(eq);
                  return (
                    <button
                      key={eq}
                      onClick={() =>
                        setForm({
                          ...form,
                          equipment: on ? form.equipment.filter((x) => x !== eq) : [...form.equipment, eq],
                        })
                      }
                      className={cx(
                        "border px-3 py-2 text-[13.5px] font-semibold capitalize transition-colors",
                        on ? "border-ink bg-ink text-paper" : "border-rule bg-paper text-warm hover:border-ink hover:text-ink",
                      )}
                    >
                      {on ? "✓ " : "+ "}{eq}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Avisos y sonido */}
        <section className="border border-rule bg-paper-2">
          <div className="rule-b flex items-center justify-between px-5 py-3">
            <h2 className="text-[18px]">Avisos y sonido</h2>
            <span className="tnum text-[12px] text-verm">03</span>
          </div>
          <div className="space-y-5 p-5">
            <div className="flex items-start justify-between gap-4 border border-rule bg-paper p-4">
              <div className="flex gap-3">
                <Bell size={18} className="mt-0.5 text-verm" />
                <div>
                  <h3 className="text-[15px] font-semibold">Notificación diaria</h3>
                  <p className="mt-1 text-[13.5px] text-warm">
                    Un recordatorio para no perder la racha. Estado:{" "}
                    <strong className="text-ink">
                      {notifPerm === "granted" ? "permitido" : notifPerm === "denied" ? "bloqueado" : notifPerm === "unsupported" ? "no soportado" : "sin permiso"}
                    </strong>
                  </p>
                </div>
              </div>
              <button
                onClick={toggleNotifications}
                role="switch"
                aria-checked={form.notifyEnabled}
                aria-label="Activar notificaciones"
                className={cx(
                  "relative h-7 w-14 shrink-0 border transition-colors",
                  form.notifyEnabled ? "border-court bg-court" : "border-rule bg-paper-3",
                )}
              >
                <span
                  className={cx(
                    "absolute top-0.5 h-5 w-6 bg-paper transition-all",
                    form.notifyEnabled ? "left-[calc(100%-1.6rem)]" : "left-0.5",
                  )}
                />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Hora del recordatorio">
                <Select
                  value={String(form.notifyHour)}
                  onChange={(e) => {
                    const hour = Number(e.target.value);
                    setForm({ ...form, notifyHour: hour });
                    window.localStorage.setItem("atlas_notify_hour", String(hour));
                    window.dispatchEvent(new Event("atlas-notify-changed"));
                  }}
                >
                  {Array.from({ length: 24 }).map((_, h) => (
                    <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>
                  ))}
                </Select>
              </Field>
              <Field label="Sonidos del entrenador">
                <button
                  onClick={toggleSound}
                  className={cx(
                    "h-11 w-full border px-4 text-[14px] font-semibold transition-colors",
                    form.soundEnabled ? "border-court bg-court text-white" : "border-rule bg-paper text-warm",
                  )}
                >
                  {form.soundEnabled ? "✓ Activados" : "Silenciados"}
                </button>
              </Field>
            </div>

            <Button variant="outline" onClick={testNotification} disabled={notifPerm !== "granted"}>
              Enviar aviso de prueba
            </Button>
          </div>
        </section>

        {/* Sin conexión */}
        <section className="border border-rule bg-paper-2">
          <div className="rule-b flex items-center justify-between px-5 py-3">
            <h2 className="text-[18px]">Uso sin conexión</h2>
            <span className="tnum text-[12px] text-verm">04</span>
          </div>
          <div className="space-y-4 p-5">
            <div className="flex gap-3 border border-rule bg-paper p-4">
              <WifiOff size={18} className="mt-0.5 text-court" />
              <div>
                <h3 className="text-[15px] font-semibold">Modo PWA activo</h3>
                <p className="mt-1 text-[13.5px] text-warm">
                  Instala ATLAS en tu pantalla de inicio (menú del navegador → «Añadir a pantalla de inicio»). Los datos ya
                  cargados y el service worker te dejan entrenar sin cobertura; solo necesitas red para sincronizar cambios.
                </p>
              </div>
            </div>
            <ul className="divide-y divide-rule border border-rule">
              <li className="flex items-center justify-between bg-paper px-4 py-3 text-[14px]">
                Rutinas y biblioteca <span className="label text-court">cachéadas</span>
              </li>
              <li className="flex items-center justify-between bg-paper px-4 py-3 text-[14px]">
                Plan de comidas <span className="label text-court">cachéado</span>
              </li>
              <li className="flex items-center justify-between bg-paper px-4 py-3 text-[14px]">
                Check-ins y registro de sesiones <span className="label text-ochre">al sincronizar</span>
              </li>
            </ul>
            <Link href="/app" className="label inline-block text-verm hover:underline">← Volver al panel</Link>
          </div>
        </section>
      </div>

      {/* Acciones */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-6">
        <Button variant="ghost" onClick={logout} className="text-warm hover:text-verm">
          <LogOut size={15} /> Cerrar sesión
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setForm(me)} disabled={busy}>
            Descartar
          </Button>
          <Button variant="verm" size="lg" onClick={() => save()} disabled={busy}>
            {busy ? <Spinner className="h-4 w-4" /> : null}
            {busy ? "Guardando…" : "Guardar cambios"}
          </Button>
        </div>
      </div>
    </div>
  );
}
