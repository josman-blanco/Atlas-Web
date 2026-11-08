"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/api";
import { Badge, Empty, Meter, cx } from "@/components/ui";
import Pictogram from "@/components/Pictogram";

type Tip = { id: number; title: string; body: string; category: string; level: string | null; goal: string | null };

const CATEGORY_ICON: Record<string, string> = {
  Entrenamiento: "sentadilla",
  Nutrición: "respirar",
  Recuperación: "estirar",
  Mentalidad: "gato",
};

export default function TipsClient({ initial, readIds }: { initial: Tip[]; readIds: number[] }) {
  const router = useRouter();
  const [read, setRead] = useState<number[]>(readIds);
  const [cat, setCat] = useState("");
  const [openId, setOpenId] = useState<number | null>(initial[0]?.id ?? null);

  const categories = useMemo(() => Array.from(new Set(initial.map((t) => t.category))), [initial]);
  const filtered = useMemo(() => (cat ? initial.filter((t) => t.category === cat) : initial), [initial, cat]);

  async function toggle(id: number) {
    const isRead = read.includes(id);
    const next = isRead ? read.filter((x) => x !== id) : [...read, id];
    setRead(next); // optimista
    setOpenId(id);
    try {
      await apiFetch("/api/auth/me", { method: "PATCH", json: { readTips: next } });
      router.refresh();
    } catch {
      setRead(read);
    }
  }

  const pct = initial.length ? Math.round((read.length / initial.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      <div className="rule-b flex flex-wrap items-end justify-between gap-4 pb-4">
        <div className="flex items-start gap-4">
          <span className="tnum mt-1.5 text-[13px] text-verm">07</span>
          <div>
            <h1 className="text-[clamp(1.75rem,5vw,2.75rem)]">Consejos del entrenador</h1>
            <p className="mt-2 max-w-xl text-[15px] text-warm">
              Fichas cortas de técnica, nutrición y recuperación. Marca las que ya hayas aplicado.
            </p>
          </div>
        </div>
        <div className="w-full max-w-[240px]">
          <div className="flex items-baseline justify-between">
            <span className="label text-warm">Leídos</span>
            <span className="tnum text-[15px]">{read.length}/{initial.length}</span>
          </div>
          <div className="mt-1.5">
            <Meter value={pct} max={100} tone="verm" height={6} />
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          onClick={() => setCat("")}
          className={cx(
            "border px-3.5 py-2 text-[13px] font-semibold transition-colors",
            !cat ? "border-ink bg-ink text-paper" : "border-rule bg-paper-2 text-warm hover:border-ink hover:text-ink",
          )}
        >
          Todos
        </button>
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={cx(
              "border px-3.5 py-2 text-[13px] font-semibold transition-colors",
              cat === c ? "border-ink bg-ink text-paper" : "border-rule bg-paper-2 text-warm hover:border-ink hover:text-ink",
            )}
          >
            {c}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6">
          <Empty
            icon={<Pictogram name="gato" className="h-20 w-20" width={8} />}
            title="No hay consejos en esa categoría"
            text="Prueba con otra categoría para ver las fichas disponibles."
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-px bg-rule md:grid-cols-2">
          {filtered.map((t, i) => {
            const isRead = read.includes(t.id);
            const isOpen = openId === t.id;
            return (
              <motion.article
                key={t.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(i * 0.04, 0.24) }}
                className="flex flex-col bg-paper-2"
              >
                <button onClick={() => setOpenId(isOpen ? null : t.id)} className="flex w-full items-start gap-4 p-5 text-left">
                  <div className={cx("flex h-16 w-16 shrink-0 items-center justify-center border", isRead ? "border-court bg-court-soft" : "border-rule bg-paper")}>
                    <Pictogram name={CATEGORY_ICON[t.category] ?? "sentadilla"} className={cx("h-12 w-12", isRead ? "text-court" : "text-ink")} width={9} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="tnum text-[12px] text-verm">{String(i + 1).padStart(2, "0")}</span>
                      <span className="label text-warm">{t.category}</span>
                      {isRead ? <Badge tone="court">Leído</Badge> : null}
                    </div>
                    <h2 className="mt-1.5 text-[17px] leading-tight">{t.title}</h2>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {t.level ? <Badge tone="neutral">{t.level}</Badge> : null}
                      {t.goal ? <Badge tone="ochre">{t.goal}</Badge> : null}
                    </div>
                  </div>
                  <span className="tnum text-[16px] text-warm">{isOpen ? "−" : "+"}</span>
                </button>

                {isOpen ? (
                  <div className="rule-t px-5 pb-5 pt-4">
                    <p className="text-[15px] leading-relaxed text-ink/85">{t.body}</p>
                    <button
                      onClick={() => toggle(t.id)}
                      className={cx(
                        "mt-4 h-10 px-4 text-[13px] font-bold uppercase tracking-wide transition-colors",
                        isRead ? "border border-rule text-warm hover:border-ink hover:text-ink" : "bg-court text-white hover:bg-court/85",
                      )}
                    >
                      {isRead ? "Marcar como pendiente" : "Marcar como leído"}
                    </button>
                  </div>
                ) : null}
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
