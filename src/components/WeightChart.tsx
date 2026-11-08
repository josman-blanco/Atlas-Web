/** Gráfica de peso: SVG puro, sin dependencias, cifras tabulares. */
export default function WeightChart({
  data,
  height = 190,
}: {
  data: Array<{ date: string; weight: number }>;
  height?: number;
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-[190px] items-center justify-center border border-dashed border-rule text-[14px] text-warm">
        Sin datos todavía — registra tu primer check-in semanal.
      </div>
    );
  }

  const W = 620;
  const H = height;
  const padX = 18;
  const padTop = 26;
  const padBottom = 30;

  const values = data.map((d) => d.weight);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const lo = min - span * 0.25;
  const hi = max + span * 0.25;

  const x = (i: number) =>
    data.length === 1 ? W / 2 : padX + (i * (W - padX * 2)) / (data.length - 1);
  const y = (v: number) => padTop + (1 - (v - lo) / (hi - lo)) * (H - padTop - padBottom);

  const points = data.map((d, i) => `${x(i)},${y(d.weight)}`).join(" ");
  const area = `${padX},${H - padBottom} ${points} ${x(data.length - 1)},${H - padBottom}`;
  const delta = values.length > 1 ? values[values.length - 1] - values[0] : 0;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Evolución del peso">
        {/* rejilla */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const yy = padTop + t * (H - padTop - padBottom);
          const val = (hi - t * (hi - lo)).toFixed(1);
          return (
            <g key={t}>
              <line x1={padX} x2={W - padX} y1={yy} y2={yy} stroke="#DAD4C7" strokeWidth="1" />
              <text x={2} y={yy + 4} fontSize="11" fill="#8A8377" fontFamily="IBM Plex Mono, monospace">
                {val}
              </text>
            </g>
          );
        })}
        <polygon points={area} fill="#E1462B" opacity="0.10" />
        <polyline
          points={points}
          fill="none"
          stroke="#E1462B"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {data.map((d, i) => (
          <g key={d.date}>
            <circle cx={x(i)} cy={y(d.weight)} r="5" fill="#F2EFE8" stroke="#E1462B" strokeWidth="3" />
            <text
              x={x(i)}
              y={H - 10}
              fontSize="11"
              fill="#8A8377"
              textAnchor="middle"
              fontFamily="IBM Plex Mono, monospace"
            >
              {d.date.slice(8)}/{d.date.slice(5, 7)}
            </text>
          </g>
        ))}
      </svg>
      <div className="absolute right-2 top-0 border border-rule bg-paper-2 px-2 py-1">
        <span className="tnum text-[13px] font-semibold" style={{ color: delta <= 0 ? "#2E5E4E" : "#E1462B" }}>
          {delta > 0 ? "+" : ""}
          {delta.toFixed(1)} kg
        </span>
      </div>
    </div>
  );
}
