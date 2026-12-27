import Link from "next/link";
import { STATUS_COLOR, STATUS_LABEL, fmtNum } from "@/lib/format";

export function PageHeader({ title, desc, children }: { title: string; desc?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold text-brand-950 sm:text-2xl">{title}</h1>
        {desc && <p className="mt-0.5 text-sm text-slate-500">{desc}</p>}
      </div>
      <div className="no-print flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export function StatCard({ label, value, sub, tone = "slate", icon }: { label: string; value: string; sub?: string; tone?: "green" | "red" | "blue" | "amber" | "slate"; icon?: string }) {
  const tones = {
    green: "from-emerald-500 to-emerald-600",
    red: "from-rose-500 to-rose-600",
    blue: "from-brand-500 to-brand-700",
    amber: "from-amber-400 to-amber-500",
    slate: "from-slate-600 to-slate-700",
  } as const;
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center gap-4 p-4">
        <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-2xl text-white ${tones[tone]}`}>{icon}</div>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-slate-500">{label}</div>
          <div className="num truncate text-xl font-bold text-slate-900 sm:text-2xl">{value}</div>
          {sub && <div className="num truncate text-xs text-slate-500">{sub}</div>}
        </div>
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge ${STATUS_COLOR[status] || "bg-slate-100 text-slate-700"}`}>{STATUS_LABEL[status] || status}</span>;
}

export function TypeBadge({ type }: { type: "income" | "expense" }) {
  return <span className={`badge ${type === "income" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>{type === "income" ? "ចំណូល" : "ចំណាយ"}</span>;
}

export function ProgressBar({ value, warn = 0.9 }: { value: number; warn?: number }) {
  const pct = Math.max(0, Math.min(1, value));
  const over = value > 1;
  const color = over ? "bg-rose-500" : value >= warn ? "bg-amber-500" : "bg-emerald-500";
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200 sm:w-32">
        <div className={`h-full ${color}`} style={{ width: `${pct * 100}%` }} />
      </div>
      <span className={`num text-xs font-semibold ${over ? "text-rose-600" : "text-slate-600"}`}>{fmtNum(value * 100, 0)}%</span>
    </div>
  );
}

export function Empty({ text = "មិនទាន់មានទិន្នន័យ" }: { text?: string }) {
  return (
    <div className="px-4 py-12 text-center text-sm text-slate-400">
      <div className="mb-2 text-3xl">📭</div>
      {text}
    </div>
  );
}

export function Pagination({ page, total, size, base }: { page: number; total: number; size: number; base: string }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages <= 1) return null;
  const href = (p: number) => `${base}${base.includes("?") ? "&" : "?"}page=${p}`;
  const nums: number[] = [];
  for (let i = Math.max(1, page - 2); i <= Math.min(pages, page + 2); i++) nums.push(i);
  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-sm">
      <span className="text-slate-500">
        ទំព័រ {page} / {pages} · សរុប {fmtNum(total, 0)} ជួរ
      </span>
      <div className="flex gap-1">
        {page > 1 && (
          <Link className="btn-ghost btn-sm" href={href(page - 1)}>
            ‹ មុន
          </Link>
        )}
        {nums.map((n) => (
          <Link key={n} href={href(n)} className={n === page ? "btn-primary btn-sm" : "btn-ghost btn-sm"}>
            {n}
          </Link>
        ))}
        {page < pages && (
          <Link className="btn-ghost btn-sm" href={href(page + 1)}>
            បន្ទាប់ ›
          </Link>
        )}
      </div>
    </div>
  );
}

export function Money({ v, cls = "" }: { v: number; cls?: string }) {
  return <span className={`num ${v < 0 ? "text-rose-600" : ""} ${cls}`}>{v < 0 ? "-" : ""}${fmtNum(Math.abs(v))}</span>;
}
