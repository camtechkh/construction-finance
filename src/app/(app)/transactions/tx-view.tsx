"use client";
import { useState } from "react";
import { deleteTransactionAction } from "@/actions/transactions";
import { ConfirmModal } from "@/components/modal";
import { useSave } from "@/components/use-save";
import { Empty, TypeBadge } from "@/components/ui";
import { fmtDate, fmtMoney, fmtUSD } from "@/lib/format";
import type { Lookups, TxRow } from "@/lib/queries";
import { TxFormModal, type TxInitial } from "./tx-form";

export function TxView({
  rows,
  lookups,
  rate,
  perms,
  userId,
  today,
  allowNoProject,
  type,
  names,
}: {
  rows: TxRow[];
  lookups: Lookups;
  rate: number;
  perms: { create: boolean; edit: boolean; editAll: boolean; del: boolean };
  userId: number;
  today: string;
  allowNoProject: boolean;
  type?: "income" | "expense";
  names?: { senders: string[]; receivers: string[] };
}) {
  const [form, setForm] = useState<TxInitial | null>(null);
  const [del, setDel] = useState<TxRow | null>(null);
  const { pending, error, submit } = useSave();
  const canEdit = (r: TxRow) => perms.editAll || (perms.edit && r.created_by === userId);

  return (
    <>
      {perms.create && (
        <div className="no-print mb-3 flex flex-wrap gap-2">
          {type !== "expense" && (
            <button className="btn-primary !bg-emerald-600 hover:!bg-emerald-700" onClick={() => setForm({ type: "income" })}>
              ＋ បន្ថែមចំណូល
            </button>
          )}
          {type !== "income" && (
            <button className="btn-primary !bg-rose-600 hover:!bg-rose-700" onClick={() => setForm({ type: "expense" })}>
              ＋ បន្ថែមចំណាយ
            </button>
          )}
        </div>
      )}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="print-table w-full min-w-[980px]">
            <thead>
              <tr>
                <th className="th">ថ្ងៃ</th>
                <th className="th">លេខឯកសារ</th>
                <th className="th">គម្រោង</th>
                {!type && <th className="th">ប្រភេទ</th>}
                <th className="th">ក្រុម</th>
                <th className="th">អ្នកផ្ញើ → អ្នកទទួល</th>
                <th className="th">ភាគី / កំណត់ចំណាំ</th>
                <th className="th text-right">ចំនួន</th>
                <th className="th text-right">គិតជា $</th>
                <th className="th no-print" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="td num whitespace-nowrap">{fmtDate(r.tx_date)}</td>
                  <td className="td whitespace-nowrap">
                    <div className="num text-xs font-semibold text-slate-700">{r.doc_no}</div>
                    {r.reference && <div className="text-xs text-slate-500">#{r.reference}</div>}
                  </td>
                  <td className="td min-w-[130px]">{r.project_name || <span className="text-slate-400">ទូទៅ</span>}</td>
                  {!type && (
                    <td className="td">
                      <TypeBadge type={r.type} />
                    </td>
                  )}
                  <td className="td whitespace-nowrap">
                    <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: r.category_color }} />
                    {r.category_name}
                  </td>
                  <td className="td min-w-[150px] text-sm">
                    {r.sender || r.receiver ? (
                      <>
                        <div className="text-slate-700">{r.sender || "—"}</div>
                        <div className="text-xs text-slate-500">→ {r.receiver || "—"}</div>
                      </>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                  <td className="td max-w-[260px]">
                    {r.party_name && <div className="truncate text-xs font-semibold text-slate-600">{r.party_name}</div>}
                    <div className="truncate text-slate-700" title={r.description || ""}>
                      {r.description}
                    </div>
                  </td>
                  <td className={`td num whitespace-nowrap text-right font-bold ${r.type === "income" ? "text-emerald-700" : "text-rose-600"}`}>
                    {r.type === "income" ? "+" : "−"}
                    {fmtMoney(r.amount, r.currency)}
                  </td>
                  <td className="td num whitespace-nowrap text-right text-slate-600">{r.currency === "KHR" ? fmtUSD(r.amount_usd) : ""}</td>
                  <td className="td no-print whitespace-nowrap text-right">
                    {canEdit(r) && (
                      <button className="btn-ghost btn-sm" onClick={() => setForm({ ...r })}>
                        កែ
                      </button>
                    )}{" "}
                    {perms.del && (
                      <button className="btn-ghost btn-sm !text-rose-600" onClick={() => setDel(r)}>
                        លុប
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <Empty text="រកមិនឃើញប្រតិបត្តិការ" />}
        </div>
      </div>

      <TxFormModal open={!!form} onClose={() => setForm(null)} initial={form} lookups={lookups} rate={rate} allowNoProject={allowNoProject} today={today} lockType={!!type} names={names} />
      <ConfirmModal
        open={!!del}
        danger
        pending={pending}
        title="លុបប្រតិបត្តិការ"
        text={del ? `តើអ្នកពិតជាចង់លុប ${del.doc_no} (${fmtDate(del.tx_date)} · ${fmtMoney(del.amount, del.currency)}) មែនទេ? សកម្មភាពនេះមិនអាចត្រឡប់វិញបានទេ។${error ? "\n⚠ " + error : ""}` : ""}
        confirmLabel="លុប"
        onClose={() => setDel(null)}
        onConfirm={() => submit(() => deleteTransactionAction(del!.id), () => setDel(null), "បានលុបប្រតិបត្តិការ")}
      />
    </>
  );
}
