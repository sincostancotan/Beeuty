type P = { date: string; v: number };

/** Small SVG line chart (no chart library): one series, dates on the x axis, min/max labelled. */
export default function Trend({ label, unit, points }: { label: string; unit: string; points: P[] }) {
  const W = 320, H = 90, pad = 6;
  const vs = points.map((p) => p.v);
  const lo = Math.min(...vs), hi = Math.max(...vs), span = hi - lo || 1;
  const xy = (p: P, i: number) => [pad + (i * (W - 2 * pad)) / Math.max(1, points.length - 1), H - pad - ((p.v - lo) / span) * (H - 2 * pad)] as const;
  const last = points[points.length - 1], first = points[0];
  return (
    <figure style={{ margin: "0 0 1rem" }}>
      <figcaption style={{ fontWeight: 500 }}>
        {label}: {last.v.toFixed(1)}{unit} <span className="muted">(pertama {first.v.toFixed(1)}{unit}, {first.date} sampai {last.date})</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label} dari ${first.date} sampai ${last.date}`} style={{ width: "100%", maxWidth: "26rem" }}>
        <polyline fill="none" style={{ stroke: "var(--accent)" }} strokeWidth="2" points={points.map((p, i) => xy(p, i).join(",")).join(" ")} />
        {points.map((p, i) => <circle key={p.date} cx={xy(p, i)[0]} cy={xy(p, i)[1]} r="3" style={{ fill: "var(--accent)" }}><title>{`${p.date}: ${p.v.toFixed(1)}${unit}`}</title></circle>)}
      </svg>
    </figure>
  );
}
