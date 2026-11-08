"use client";

import { useEffect, useRef, useState } from "react";
import { Lock, Pause, Play, RotateCcw } from "lucide-react";
import { Badge, cx } from "@/components/ui";
import Pictogram from "@/components/Pictogram";
import { sfx } from "@/lib/sound";

export type PostView = {
  id: number;
  title: string;
  body: string;
  kind: string;
  mediaUrl: string;
  youtubeUrl: string;
  audioUrl: string;
  sourceUrl: string;
  sourceName: string;
  visibility: string;
  timerSeconds: number;
  pinned: boolean;
  createdAt: string | Date;
  authorName?: string;
};

const KIND_LABEL: Record<string, string> = {
  texto: "Texto",
  imagen: "Imagen",
  gif: "GIF",
  video: "Vídeo YouTube",
  audio: "Audio",
  cronometro: "Cronómetro",
};

const KIND_ICON: Record<string, string> = {
  texto: "respirar",
  imagen: "estirar",
  gif: "estirar",
  video: "polea",
  audio: "gato",
  cronometro: "gemelos",
};

function youtubeId(url: string): string {
  const m = url.match(/(?:youtu\.be\/|[?&]v=|shorts\/|embed\/)([A-Za-z0-9_-]{6,})/);
  return m?.[1] ?? "";
}

function mmss(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Cronómetro integrado en la publicación: cuenta atrás con aviso sonoro. */
function Cronometro({ seconds }: { seconds: number }) {
  const [left, setLeft] = useState(seconds);
  const [running, setRunning] = useState(false);
  const beepedRef = useRef(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setLeft((v) => {
        const next = Math.max(0, v - 1);
        if (next === 0) {
          setRunning(false);
          sfx.complete();
        } else if (next <= 3) {
          sfx.tick();
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    setLeft(seconds);
    setRunning(false);
    beepedRef.current = false;
  }, [seconds]);

  const pct = seconds > 0 ? (left / seconds) * 100 : 0;

  return (
    <div className="flex flex-col items-center gap-4 border border-rule bg-ink px-6 py-7 text-paper">
      <span className="label text-white/50">Cronómetro de {seconds} s</span>
      <div className="tnum text-[clamp(3rem,12vw,5rem)] font-semibold leading-none text-verm">{mmss(left)}</div>
      <div className="h-2 w-full max-w-sm bg-white/15">
        <div className="h-full bg-verm transition-[width] duration-1000 ease-linear" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => {
            if (left === 0) setLeft(seconds);
            setRunning((r) => !r);
            if (!running) sfx.start();
          }}
          className="inline-flex h-11 items-center gap-2 bg-verm px-5 text-[13px] font-bold uppercase tracking-wider text-white hover:bg-verm-dark"
        >
          {running ? <Pause size={16} /> : <Play size={16} />}
          {running ? "Pausar" : left === 0 ? "Repetir" : "Empezar"}
        </button>
        <button
          onClick={() => {
            setRunning(false);
            setLeft(seconds);
            sfx.soft();
          }}
          className="inline-flex h-11 items-center gap-2 border border-white/40 px-5 text-[13px] font-bold uppercase tracking-wider hover:bg-paper hover:text-ink"
        >
          <RotateCcw size={16} /> Reiniciar
        </button>
      </div>
    </div>
  );
}

export default function PostCard({
  post,
  locked = false,
  canManage = false,
  onEdit,
  onDelete,
}: {
  post: PostView;
  locked?: boolean;
  canManage?: boolean;
  onEdit?: (p: PostView) => void;
  onDelete?: (p: PostView) => void;
}) {
  const date = new Date(post.createdAt).toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const yt = post.kind === "video" ? youtubeId(post.youtubeUrl) : "";

  return (
    <article
      className={cx(
        "flex flex-col border bg-paper-2 transition-colors",
        post.pinned ? "border-verm" : "border-rule",
        locked && "relative",
      )}
    >
      <div className="rule-b flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {post.pinned ? <Badge tone="verm">Destacada</Badge> : null}
          <Badge tone="neutral">{KIND_LABEL[post.kind] ?? "Texto"}</Badge>
          <Badge tone={post.visibility === "vip" ? "ochre" : "court"}>
            {post.visibility === "vip" ? "Zona VIP" : "Pública"}
          </Badge>
        </div>
        <span className="tnum text-[12px] text-warm">{date}</span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start gap-3">
          <Pictogram
            name={KIND_ICON[post.kind] ?? "respirar"}
            className="h-12 w-12 shrink-0 text-ink"
            width={9}
          />
          <div className="min-w-0">
            <h2 className="text-[18px] leading-tight">{post.title}</h2>
            {post.authorName ? <span className="label mt-1 block text-warm">{post.authorName}</span> : null}
          </div>
        </div>

        {locked ? (
          <div className="mt-4 flex flex-1 flex-col items-center justify-center gap-3 border border-dashed border-ochre bg-ochre/10 px-5 py-8 text-center">
            <Lock size={26} className="text-ochre" />
            <h3 className="text-[16px]">Contenido exclusivo VIP</h3>
            <p className="max-w-sm text-[14px] text-warm">
              Esta publicación está reservada para las personas con acceso VIP. Pide el acceso al administrador desde
              la zona VIP.
            </p>
          </div>
        ) : (
          <>
            {post.body ? (
              <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-ink/85">{post.body}</p>
            ) : null}

            {post.kind === "imagen" || post.kind === "gif" ? (
              post.mediaUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={post.mediaUrl}
                  alt={post.title}
                  loading="lazy"
                  className="mt-4 max-h-[420px] w-full border border-rule object-cover"
                />
              ) : null
            ) : null}

            {post.kind === "video" ? (
              yt ? (
                <div className="mt-4 aspect-video w-full border border-rule bg-ink">
                  <iframe
                    className="h-full w-full"
                    src={`https://www.youtube.com/embed/${yt}`}
                    title={post.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    loading="lazy"
                  />
                </div>
              ) : (
                <p className="mt-4 border border-dashed border-rule p-3 text-[14px] text-warm">
                  Enlace de YouTube no válido: {post.youtubeUrl || "vacío"}.
                </p>
              )
            ) : null}

            {post.kind === "audio" ? (
              post.audioUrl ? (
                <audio controls preload="none" src={post.audioUrl} className="mt-4 w-full">
                  Tu navegador no reproduce audio.
                </audio>
              ) : null
            ) : null}

            {post.kind === "cronometro" ? (
              <div className="mt-4">
                <Cronometro seconds={post.timerSeconds || 60} />
              </div>
            ) : null}
          </>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-3">
          {post.sourceName || post.sourceUrl ? (
            <span className="text-[13px] text-warm">
              Fuente:{" "}
              {post.sourceUrl ? (
                <a
                  href={post.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-court underline underline-offset-4"
                >
                  {post.sourceName || post.sourceUrl}
                </a>
              ) : (
                <strong className="text-ink">{post.sourceName}</strong>
              )}
            </span>
          ) : (
            <span className="label text-warm">Sin fuente declarada</span>
          )}

          {canManage ? (
            <span className="flex gap-2">
              <button
                onClick={() => onEdit?.(post)}
                className="h-9 border border-ink px-3 text-[12px] font-bold uppercase tracking-wide hover:bg-ink hover:text-paper"
              >
                Editar
              </button>
              <button
                onClick={() => onDelete?.(post)}
                className="h-9 border border-verm px-3 text-[12px] font-bold uppercase tracking-wide text-verm hover:bg-verm hover:text-white"
              >
                Borrar
              </button>
            </span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
