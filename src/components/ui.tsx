import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "verm" | "outline" | "ghost" | "court";
  size?: "sm" | "md" | "lg";
};

export function Button({ variant = "primary", size = "md", className, ...rest }: ButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 font-semibold uppercase tracking-wide transition-all duration-150 disabled:opacity-40 disabled:pointer-events-none select-none";
  const sizes = {
    sm: "h-9 px-3 text-[12px]",
    md: "h-11 px-5 text-[13px]",
    lg: "h-14 px-7 text-[14px]",
  }[size];
  const variants = {
    primary: "bg-ink text-paper hover:bg-ink-2 active:translate-y-px",
    verm: "bg-verm text-white hover:bg-verm-dark active:translate-y-px",
    court: "bg-court text-white hover:bg-court/85 active:translate-y-px",
    outline: "border border-ink text-ink hover:bg-ink hover:text-paper",
    ghost: "text-ink hover:bg-paper-3",
  }[variant];
  return <button className={cx(base, sizes, variants, "rounded-[2px]", className)} {...rest} />;
}

const fieldBase =
  "w-full h-11 px-3 bg-paper-2 border border-rule text-ink text-[15px] rounded-[2px] placeholder:text-warm focus:border-ink focus:outline-none transition-colors";

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(fieldBase, className)} {...rest} />;
}

export function Select({ className, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cx(fieldBase, "appearance-none pr-8", className)} {...rest} />;
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(fieldBase, "h-auto min-h-24 py-2", className)} {...rest} />;
}

export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cx("block", className)}>
      <span className="label text-warm">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && !error ? <span className="mt-1 block text-[12px] text-warm">{hint}</span> : null}
      {error ? <span className="mt-1 block text-[12px] font-semibold text-verm">{error}</span> : null}
    </label>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "verm" | "court" | "ochre" | "ink";
}) {
  const tones = {
    neutral: "border-rule text-warm",
    verm: "border-verm text-verm",
    court: "border-court text-court",
    ochre: "border-ochre text-ink",
    ink: "border-ink text-ink",
  }[tone];
  return (
    <span className={cx("label inline-flex items-center border px-2 py-[3px] leading-none", tones)}>
      {children}
    </span>
  );
}

/** Cabecera de bloque numerada: 01 / RUTINAS — el sello del manual impreso. */
export function SectionHead({
  num,
  title,
  hint,
  action,
}: {
  num: string;
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rule-b flex flex-wrap items-end justify-between gap-4 pb-4">
      <div className="flex items-start gap-4">
        <span className="tnum mt-1 text-[13px] font-medium text-verm">{num}</span>
        <div>
          <h1 className="text-[clamp(1.75rem,5vw,2.75rem)]">{title}</h1>
          {hint ? <p className="mt-2 max-w-xl text-[15px] text-warm">{hint}</p> : null}
        </div>
      </div>
      {action}
    </div>
  );
}

export function Empty({
  title,
  text,
  action,
  icon,
}: {
  title: string;
  text: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="grain flex flex-col items-center justify-center border border-dashed border-rule bg-paper-2 px-6 py-14 text-center">
      <div className="mb-4 text-warm">{icon}</div>
      <h3 className="text-lg">{title}</h3>
      <p className="mt-2 max-w-md text-[15px] text-warm">{text}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <svg className={cx("h-5 w-5 animate-spin", className)} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" opacity="0.2" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function LoadingBlock({ label = "Cargando…" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 px-1 py-10 text-warm">
      <Spinner />
      <span className="label">{label}</span>
    </div>
  );
}

/** Aviso efímero (altas, borrados, errores). */
export function Toast({
  kind = "ok",
  children,
}: {
  kind?: "ok" | "error";
  children: ReactNode;
}) {
  if (!children) return null;
  return (
    <div
      role="status"
      className={cx(
        "flex items-center gap-2 border px-3 py-2 text-[13px] font-semibold",
        kind === "ok" ? "border-court bg-court-soft text-court" : "border-verm bg-verm-soft text-verm-dark",
      )}
    >
      <span aria-hidden>{kind === "ok" ? "✓" : "!"}</span>
      {children}
    </div>
  );
}

/** Barra de progreso de macro / volumen. */
export function Meter({
  value,
  max,
  tone = "ink",
  height = 8,
}: {
  value: number;
  max: number;
  tone?: "ink" | "verm" | "court" | "ochre";
  height?: number;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const colors = { ink: "bg-ink", verm: "bg-verm", court: "bg-court", ochre: "bg-ochre" }[tone];
  return (
    <div className="w-full bg-paper-3" style={{ height }}>
      <div
        className={cx("h-full transition-[width] duration-500", colors)}
        style={{ width: `${pct}%` }}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        role="progressbar"
      />
    </div>
  );
}

/** Tarjeta-ficha: recta, con regla superior numerada. */
export function Ficha({
  children,
  className,
  num,
}: {
  children: ReactNode;
  className?: string;
  num?: string;
}) {
  return (
    <section className={cx("border border-rule bg-paper-2", className)}>
      {num ? (
        <div className="rule-b flex items-center justify-between px-4 py-2">
          <span className="tnum text-[12px] text-verm">{num}</span>
        </div>
      ) : null}
      {children}
    </section>
  );
}
