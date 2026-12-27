"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type FilterDef =
  | { name: string; label: string; kind: "date" }
  | { name: string; label: string; kind: "search" }
  | { name: string; label: string; kind: "select"; options: { value: string | number; label: string }[]; allLabel?: string };

function phnomPenhToday() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Phnom_Penh" });
}

export function FilterBar({ fields, presets = true, keep = [] }: { fields: FilterDef[]; presets?: boolean; keep?: string[] }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") || "");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => setQ(sp.get("q") || ""), [sp]);

  const push = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams(sp.toString());
    p.delete("page");
    for (const [k, v] of Object.entries(patch)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    router.replace(`${path}?${p.toString()}`, { scroll: false });
  };

  const preset = (kind: "month" | "year" | "all") => {
    const t = phnomPenhToday();
    if (kind === "all") return push({ from: null, to: null });
    if (kind === "month") return push({ from: t.slice(0, 7) + "-01", to: t });
    push({ from: t.slice(0, 4) + "-01-01", to: t });
  };
  void keep;

  return (
    <div className="card no-print mb-4 p-3">
      <div className="flex flex-wrap items-end gap-3">
        {fields.map((f) => (
          <div key={f.name} className={f.kind === "search" ? "min-w-[180px] flex-1" : ""}>
            <label className="label">{f.label}</label>
            {f.kind === "date" && <input type="date" className="input !w-[150px]" value={sp.get(f.name) || ""} onChange={(e) => push({ [f.name]: e.target.value || null })} />}
            {f.kind === "select" && (
              <select className="input !w-auto min-w-[140px] max-w-[220px]" value={sp.get(f.name) || ""} onChange={(e) => push({ [f.name]: e.target.value || null })}>
                <option value="">{f.allLabel || "ទាំងអស់"}</option>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            )}
            {f.kind === "search" && (
              <input
                className="input"
                placeholder="ស្វែងរក..."
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  if (timer.current) clearTimeout(timer.current);
                  const v = e.target.value;
                  timer.current = setTimeout(() => push({ [f.name]: v.trim() || null }), 400);
                }}
              />
            )}
          </div>
        ))}
        {presets && (
          <div className="flex gap-1.5 pb-0.5">
            <button className="btn-ghost btn-sm" onClick={() => preset("month")}>
              ខែនេះ
            </button>
            <button className="btn-ghost btn-sm" onClick={() => preset("year")}>
              ឆ្នាំនេះ
            </button>
            <button className="btn-ghost btn-sm" onClick={() => preset("all")}>
              ទាំងអស់
            </button>
          </div>
        )}
        {sp.toString() && (
          <button className="btn-ghost btn-sm mb-0.5" onClick={() => router.replace(path)}>
            ✕ សម្អាត
          </button>
        )}
      </div>
    </div>
  );
}
