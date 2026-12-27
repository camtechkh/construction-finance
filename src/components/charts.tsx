import { fmtNum, shortMonth } from "@/lib/format";

/** ក្រាហ្វិកជួរឈរ ចំណូល vs ចំណាយ ប្រចាំខែ (SVG សុទ្ធ មិនប្រើ library) */
export function MonthlyChart({ data }: { data: { m: string; income: number; expense: number }[] }) {
  if (!data.length) return <div className="py-16 text-center text-sm text-slate-400">មិនទាន់មានទិន្នន័យ</div>;
  const rows = data.slice(-12);
  const max = Math.max(1, ...rows.flatMap((r) => [r.income, r.expense]));
  const nice = (() => {
    const p = Math.pow(10, Math.floor(Math.log10(max)));
    const n = max / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
  })();
  const H = 220,
    W = Math.max(480, rows.length * 70),
    L = 56,
    B = 34,
    T = 10;
  const ih = H - B - T;
  const bw = Math.min(22, ((W - L) / rows.length - 14) / 2);
  const x = (i: number) => L + ((W - L) / rows.length) * (i + 0.5);
  const y = (v: number) => T + ih - (v / nice) * ih;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * nice);
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ minWidth: Math.min(W, 640) }} className="h-56 w-full" role="img" aria-label="ក្រាហ្វិកចំណូលចំណាយប្រចាំខែ">
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={L} x2={W} y1={y(t)} y2={y(t)} stroke="#e2e8f0" strokeDasharray={i ? "3 3" : undefined} />
            <text x={L - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#64748b">
              {t >= 1000 ? `${fmtNum(t / 1000, t % 1000 ? 1 : 0)}K` : fmtNum(t, 0)}
            </text>
          </g>
        ))}
        {rows.map((r, i) => (
          <g key={r.m}>
            <rect x={x(i) - bw - 1} y={y(r.income)} width={bw} height={Math.max(0, T + ih - y(r.income))} rx="3" fill="#10b981">
              <title>{`ចំណូល $${fmtNum(r.income)}`}</title>
            </rect>
            <rect x={x(i) + 1} y={y(r.expense)} width={bw} height={Math.max(0, T + ih - y(r.expense))} rx="3" fill="#f43f5e">
              <title>{`ចំណាយ $${fmtNum(r.expense)}`}</title>
            </rect>
            <text x={x(i)} y={H - 12} textAnchor="middle" fontSize="10.5" fill="#475569">
              {shortMonth(r.m)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function Donut({ data, total }: { data: { name: string; color: string; total: number }[]; total: number }) {
  if (!data.length || total <= 0) return <div className="py-12 text-center text-sm text-slate-400">មិនទាន់មានទិន្នន័យ</div>;
  const R = 52,
    C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className="flex flex-wrap items-center justify-center gap-5">
      <svg viewBox="0 0 140 140" className="h-40 w-40 shrink-0 -rotate-90" role="img" aria-label="ក្រាហ្វិកចំណាយតាមក្រុម">
        <circle cx="70" cy="70" r={R} fill="none" stroke="#f1f5f9" strokeWidth="22" />
        {data.map((d, i) => {
          const len = (d.total / total) * C;
          const el = (
            <circle key={i} cx="70" cy="70" r={R} fill="none" stroke={d.color} strokeWidth="22" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc}>
              <title>{`${d.name}: $${fmtNum(d.total)} (${fmtNum((d.total / total) * 100, 1)}%)`}</title>
            </circle>
          );
          acc += len;
          return el;
        })}
      </svg>
      <ul className="min-w-[180px] space-y-1.5 text-sm">
        {data.map((d, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: d.color }} />
            <span className="flex-1 truncate">{d.name}</span>
            <span className="num text-xs font-semibold text-slate-600">{fmtNum((d.total / total) * 100, 1)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
