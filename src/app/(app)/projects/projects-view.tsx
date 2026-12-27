"use client";
import Link from "next/link";
import { useState } from "react";
import { deleteProjectAction } from "@/actions/masters";
import { ConfirmModal } from "@/components/modal";
import { useSave } from "@/components/use-save";
import { Empty, Money, ProgressBar, StatusBadge } from "@/components/ui";
import { fmtDate, fmtUSD } from "@/lib/format";
import type { ProjectRow } from "@/lib/queries";
import { ProjectFormModal, type ProjectInitial } from "./project-form";

export function ProjectsView({ rows, canManage, expenseCategories }: { rows: ProjectRow[]; canManage: boolean; expenseCategories: { id: number; name: string }[] }) {
  const [form, setForm] = useState<ProjectInitial | null>(null);
  const [del, setDel] = useState<ProjectRow | null>(null);
  const { pending, error, submit } = useSave();
  return (
    <>
      {canManage && (
        <div className="no-print mb-3">
          <button className="btn-primary" onClick={() => setForm({})}>
            ＋ គម្រោងថ្មី
          </button>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((p) => {
          const used = p.budget > 0 ? p.expense / p.budget : null;
          return (
            <div key={p.id} className="card flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link href={`/projects/${p.id}`} className="block truncate text-base font-bold text-brand-700 hover:underline">
                    {p.name}
                  </Link>
                  <div className="text-xs text-slate-500">
                    {p.code && <span className="mr-2">{p.code}</span>}
                    {p.client_name}
                    {p.location ? ` · ${p.location}` : ""}
                  </div>
                </div>
                <StatusBadge status={p.status} />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-emerald-50 p-2">
                  <div className="text-[11px] font-semibold text-emerald-700">ចំណូល</div>
                  <div className="num text-sm font-bold">{fmtUSD(p.income)}</div>
                </div>
                <div className="rounded-lg bg-rose-50 p-2">
                  <div className="text-[11px] font-semibold text-rose-700">ចំណាយ</div>
                  <div className="num text-sm font-bold">{fmtUSD(p.expense)}</div>
                </div>
                <div className="rounded-lg bg-brand-50 p-2">
                  <div className="text-[11px] font-semibold text-brand-700">សមតុល្យ</div>
                  <div className="text-sm font-bold">
                    <Money v={p.income - p.expense} />
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                <span>ថវិកា: {p.budget > 0 ? fmtUSD(p.budget) : "—"}</span>
                {used != null ? <ProgressBar value={used} /> : <span>មិនទាន់កំណត់ថវិកា</span>}
              </div>
              {(p.start_date || p.end_date) && (
                <div className="mt-1 text-xs text-slate-400">
                  {fmtDate(p.start_date)} → {fmtDate(p.end_date) || "…"}
                </div>
              )}
              <div className="no-print mt-4 flex gap-2 border-t border-slate-100 pt-3">
                <Link href={`/projects/${p.id}`} className="btn-ghost btn-sm flex-1">
                  លម្អិត
                </Link>
                {canManage && (
                  <>
                    <button className="btn-ghost btn-sm" onClick={() => setForm({ ...p })}>
                      កែ
                    </button>
                    <button className="btn-ghost btn-sm !text-rose-600" onClick={() => setDel(p)}>
                      លុប
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {!rows.length && (
        <div className="card">
          <Empty text="មិនទាន់មានគម្រោង" />
        </div>
      )}
      <ProjectFormModal open={!!form} onClose={() => setForm(null)} initial={form} expenseCategories={expenseCategories} />
      <ConfirmModal
        open={!!del}
        danger
        pending={pending}
        title="លុបគម្រោង"
        text={del ? `តើអ្នកចង់លុបគម្រោង «${del.name}» មែនទេ?${error ? "\n⚠ " + error : ""}` : ""}
        confirmLabel="លុប"
        onClose={() => setDel(null)}
        onConfirm={() => submit(() => deleteProjectAction(del!.id), () => setDel(null), "បានលុបគម្រោង")}
      />
    </>
  );
}
