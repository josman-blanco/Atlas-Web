"use client";

import { useEffect } from "react";

const PHRASES = [
  "Tu rutina de hoy está lista. 35 minutos y la racha sigue viva.",
  "Hoy toca entreno: el sofá no gana. Vamos a por la serie 1.",
  "Recuerda tu check-in semanal: con nuevas medidas llega un plan nuevo.",
  "Hidratación y proteína también entrenan. No te olvides del agua.",
];

function scheduleNotifications() {
  const enabled = window.localStorage.getItem("atlas_notify") === "1";
  const hour = Number(window.localStorage.getItem("atlas_notify_hour") ?? "8");
  const timers = (window as unknown as { __atlasTimers?: number[] }).__atlasTimers ?? [];
  timers.forEach((t) => window.clearTimeout(t));
  (window as unknown as { __atlasTimers?: number[] }).__atlasTimers = [];
  if (!enabled || !("Notification" in window) || Notification.permission !== "granted") return;

  const now = new Date();
  const next = new Date(now);
  next.setHours(hour, 0, 0, 0);
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
  const delay = Math.min(next.getTime() - now.getTime(), 2 ** 31 - 1);

  const id = window.setTimeout(() => {
    const body = PHRASES[new Date().getDate() % PHRASES.length];
    navigator.serviceWorker?.ready
      .then((reg) => reg.showNotification("ATLAS · Sesión de hoy", { body, icon: "/icon.svg", tag: "atlas-daily" }))
      .catch(() => {
        new Notification("ATLAS · Sesión de hoy", { body, icon: "/icon.svg", tag: "atlas-daily" });
      });
    scheduleNotifications();
  }, delay);
  (window as unknown as { __atlasTimers?: number[] }).__atlasTimers = [id];
}

/** Registra el service worker y programa la notificación diaria de motivación. */
export default function PwaRegister() {
  useEffect(() => {
    const onLoad = () => {
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("/sw.js").catch(() => {
          /* sin SW la app sigue funcionando en línea */
        });
      }
      scheduleNotifications();
    };
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });

    window.addEventListener("atlas-notify-changed", scheduleNotifications);
    return () => {
      window.removeEventListener("load", onLoad);
      window.removeEventListener("atlas-notify-changed", scheduleNotifications);
    };
  }, []);
  return null;
}
