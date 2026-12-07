// Minimal dependency-free grouped bar chart (SVG, server-rendered).
export function BarChart({ data, aLabel, bLabel }: { data: Array<{ label: string; a: number; b: number }>; aLabel: string; bLabel: string }) {
  if (data.length === 0) return <p className="empty">No flows in the last seven days.</p>;
  const W = 720, H = 220, P = 28;
  const max = Math.max(1, ...data.flatMap((d) => [d.a, d.b]));
  const bw = (W - P * 2) / data.length;
  const y = (v: number) => H - P - (v / max) * (H - P * 2);
  return (
    <div className="chart">
      <div className="legend" style={{ marginBottom: 8 }}><span><i className="c-senior" />{aLabel}</span><span><i className="c-junior" />{bLabel}</span></div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${aLabel} and ${bLabel} per day`}>
        <line className="axis" x1={P} x2={W - P} y1={H - P} y2={H - P} />
        <text className="lbl" x={P} y={14}>{max.toLocaleString("en-US", { maximumFractionDigits: 0 })} USDC</text>
        {data.map((d, i) => {
          const x = P + i * bw + bw * 0.15;
          const w = (bw * 0.7) / 2;
          return (
            <g key={d.label}>
              <rect x={x} y={y(d.a)} width={w - 2} height={H - P - y(d.a)} rx={3} fill="var(--accent)"><title>{`${d.label} ${aLabel}: ${d.a.toFixed(2)}`}</title></rect>
              <rect x={x + w} y={y(d.b)} width={w - 2} height={H - P - y(d.b)} rx={3} fill="var(--violet)"><title>{`${d.label} ${bLabel}: ${d.b.toFixed(2)}`}</title></rect>
              <text className="lbl" x={x + w} y={H - 8} textAnchor="middle">{d.label}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
