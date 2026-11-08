"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, X } from "lucide-react";
import { apiFetch, message } from "@/lib/api";
import { Button, Empty, Field, Input, Select, Spinner, Textarea, Toast, cx } from "@/components/ui";
import PostCard, { type PostView } from "@/components/PostCard";
import Pictogram from "@/components/Pictogram";

const KINDS = [
  { v: "texto", l: "Texto" },
  { v: "imagen", l: "Imagen" },
  { v: "gif", l: "GIF" },
  { v: "video", l: "Vídeo de YouTube" },
  { v: "audio", l: "Audio" },
  { v: "cronometro", l: "Cronómetro" },
];

const blank = {
  title: "",
  body: "",
  kind: "texto",
  mediaUrl: "",
  youtubeUrl: "",
  audioUrl: "",
  sourceName: "",
  sourceUrl: "",
  visibility: "publica",
  timerSeconds: 60,
  pinned: false,
};

export default function AdminPosts({
  initial,
  authorNames,
  meId,
}: {
  initial: PostView[];
  authorNames: Record<number, string>;
  meId: number;
}) {
  const router = useRouter();
  const [items, setItems] = useState<PostView[]>(initial);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PostView | null>(null);
  const [form, setForm] = useState<typeof blank>(blank);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const notify = (kind: "ok" | "error", text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 3500);
  };

  const vipCount = useMemo(() => items.filter((i) => i.visibility === "vip").length, [items]);

  function openNew() {
    setEditing(null);
    setForm(blank);
    setOpen(true);
  }

  function openEdit(p: PostView) {
    setEditing(p);
    setForm({
      title: p.title,
      body: p.body,
      kind: p.kind,
      mediaUrl: p.mediaUrl,
      youtubeUrl: p.youtubeUrl,
      audioUrl: p.audioUrl,
      sourceName: p.sourceName,
      sourceUrl: p.sourceUrl,
      visibility: p.visibility,
      timerSeconds: p.timerSeconds,
      pinned: p.pinned,
    });
    setOpen(true);
  }

  async function save() {
    if (!form.title.trim()) return notify("error", "La publicación necesita título.");
    setBusy(true);
    const payload = { ...form, timerSeconds: Number(form.timerSeconds) };
    try {
      if (editing) {
        const res = await apiFetch<{ item: PostView }>(`/api/posts/${editing.id}`, { method: "PATCH", json: payload });
        setItems((l) => l.map((x) => (x.id === editing.id ? { ...res.item, createdAt: res.item.createdAt } : x)));
        notify("ok", "Publicación actualizada.");
      } else {
        const res = await apiFetch<{ item: PostView }>("/api/posts", { method: "POST", json: payload });
        setItems((l) => [{ ...res.item, createdAt: res.item.createdAt }, ...l]);
        notify("ok", "Publicación creada.");
      }
      setOpen(false);
      router.refresh();
    } catch (err) {
      notify("error", message(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(p: PostView) {
    const snapshot = items;
    setItems((l) => l.filter((x) => x.id !== p.id));
    try {
      await apiFetch(`/api/posts/${p.id}`, { method: "DELETE" });
      notify("ok", "Publicación eliminada.");
      router.refresh();
    } catch (err) {
      setItems(snapshot);
      notify("error", message(err));
    }
  }

  return (
    <section className="border border-rule bg-paper-2">
      <div className="rule-b flex items-center justify-between px-5 py-3">
        <div className="flex items-baseline gap-3">
          <h2 className="text-[19px]">Publicaciones</h2>
          <span className="tnum text-[12px] text-warm">{items.length} · {vipCount} vip</span>
        </div>
        <Button variant="verm" size="sm" onClick={openNew}>
          <Plus size={15} /> Nueva
        </Button>
      </div>

      {toast ? (
        <div className="p-4 pb-0">
          <Toast kind={toast.kind}>{toast.text}</Toast>
        </div>
      ) : null}

      <div className="max-h-[70vh] space-y-4 overflow-y-auto p-4">
        {items.length === 0 ? (
          <Empty
            icon={<Pictogram name="respirar" className="h-16 w-16" width={9} />}
            title="Sin publicaciones"
            text="Crea la primera entrada: puede ser texto, una imagen, un GIF, un vídeo de YouTube, un audio o un cronómetro."
            action={
              <Button variant="verm" size="sm" onClick={openNew}>
                <Plus size={15} /> Crear publicación
              </Button>
            }
          />
        ) : (
          items.map((p) => (
            <PostCard
              key={p.id}
              post={p}
              canManage
              onEdit={openEdit}
              onDelete={remove}
              locked={false}
            />
          ))
        )}
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-ink/60" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 0.8, 0.24, 1] }}
              className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden bg-paper"
            >
              <div className="flex items-center justify-between bg-ink px-5 py-4 text-paper">
                <div className="flex items-baseline gap-3">
                  <span className="tnum text-[12px] text-verm">{editing ? "EDITAR" : "NUEVA"}</span>
                  <h2 className="text-[19px]">{editing ? editing.title : "Publicación"}</h2>
                </div>
                <button onClick={() => setOpen(false)} aria-label="Cerrar" className="hover:text-verm">
                  <X size={22} />
                </button>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto p-5">
                <Field label="Título *">
                  <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Cómo estructurar tu semana" />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Tipo de publicación">
                    <Select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                      {KINDS.map((k) => (
                        <option key={k.v} value={k.v}>{k.l}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Visibilidad">
                    <Select value={form.visibility} onChange={(e) => setForm({ ...form, visibility: e.target.value })}>
                      <option value="publica">Pública (todos)</option>
                      <option value="vip">VIP (solo zona privada)</option>
                    </Select>
                  </Field>
                </div>

                <Field label="Texto" hint="Puedes usar saltos de línea para separar párrafos.">
                  <Textarea rows={5} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Escribe el contenido…" />
                </Field>

                {form.kind === "imagen" || form.kind === "gif" ? (
                  <Field
                    label={form.kind === "gif" ? "URL del GIF" : "URL de la imagen"}
                    hint="Pega la URL de cualquier imagen (JPG, PNG o GIF). También sirven las de /images del propio sitio."
                  >
                    <Input value={form.mediaUrl} onChange={(e) => setForm({ ...form, mediaUrl: e.target.value })} placeholder="https://…/foto.jpg" />
                  </Field>
                ) : null}

                {form.kind === "video" ? (
                  <Field label="Enlace de YouTube" hint="Acepta youtube.com/watch?v=… o youtu.be/…">
                    <Input value={form.youtubeUrl} onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })} placeholder="https://www.youtube.com/watch?v=…" />
                  </Field>
                ) : null}

                {form.kind === "audio" ? (
                  <Field label="URL del audio" hint="Archivo MP3, WAV o M4A alojado en cualquier sitio.">
                    <Input value={form.audioUrl} onChange={(e) => setForm({ ...form, audioUrl: e.target.value })} placeholder="https://…/audio.mp3" />
                  </Field>
                ) : null}

                {form.kind === "cronometro" ? (
                  <Field label="Duración del cronómetro (segundos)" hint="Entre 5 y 3600 segundos.">
                    <Input type="number" min={5} max={3600} className="tnum" value={form.timerSeconds} onChange={(e) => setForm({ ...form, timerSeconds: Number(e.target.value) })} />
                  </Field>
                ) : null}

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Fuente (nombre)">
                    <Input value={form.sourceName} onChange={(e) => setForm({ ...form, sourceName: e.target.value })} placeholder="Organización Mundial de la Salud" />
                  </Field>
                  <Field label="Fuente (enlace)">
                    <Input value={form.sourceUrl} onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })} placeholder="https://…" />
                  </Field>
                </div>

                <label className="flex cursor-pointer items-center gap-3 border border-rule bg-paper-2 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={form.pinned}
                    onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
                    className="h-4 w-4 accent-[#E1462B]"
                  />
                  <span className="text-[14.5px]">
                    Destacada <span className="text-warm">— aparece la primera del feed</span>
                  </span>
                </label>

                <div className={cx("border px-4 py-3 text-[13.5px]", form.visibility === "vip" ? "border-ochre bg-ochre/10 text-ink" : "border-court bg-court-soft text-court")}>
                  {form.visibility === "vip"
                    ? "Solo la verán los usuarios con acceso VIP (y los administradores)."
                    : "La verán todos los usuarios registrados."}
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-rule bg-paper-2 px-5 py-4">
                <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>Cancelar</Button>
                <Button variant="verm" onClick={save} disabled={busy}>
                  {busy ? <Spinner className="h-4 w-4" /> : null}
                  {busy ? "Guardando…" : editing ? "Guardar cambios" : "Publicar"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
