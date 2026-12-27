"use client";
import Link from "next/link";
import { useState } from "react";
import { deletePartyAction, savePartyAction } from "@/actions/masters";
import { ConfirmModal, Field, FormError, Modal } from "@/components/modal";
import { useSave } from "@/components/use-save";
import { Empty } from "@/components/ui";
import { fmtUSD, PARTY_TYPE_LABEL } from "@/lib/format";

type Row = { id: number; name: string; type: string; phone: string | null; address: string | null; note: string | null; active: boolean; income: number; expense: number; tx_count: number };

export function PartiesView({ rows, canManage }: { rows: Row[]; canManage: boolean }) {
  const [edit, setEdit] = useState<Partial<Row> | null>(null);
  const [del, setDel] = useState<Row | null>(null);
  const [f, setF] = useState<any>({});
  const save = useSave();
  const rm = useSave();
  const open = (r: Partial<Row>) => {
    save.setError(null);
    setF({ name: r.name || "", type: r.type || "supplier", phone: r.phone || "", address: r.address || "", note: r.note || "", active: r.active ?? true });
    setEdit(r);
  };
  return (
    <>
      {canManage && (
        <div className="no-print mb-3">
          <button className="btn-primary" onClick={() => open({})}>
            ＋ បន្ថែមភាគី
          </button>
        </div>
      )}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px]">
            <thead>
              <tr>
                <th className="th">ឈ្មោះ</th>
                <th className="th">ប្រភេទ</th>
                <th className="th">ទូរស័ព្ទ</th>
                <th className="th">អាសយដ្ឋាន</th>
                <th className="th text-right">ទទួលពី (ចំណូល)</th>
                <th className="th text-right">បង់ទៅ (ចំណាយ)</th>
                <th className="th no-print" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className={`hover:bg-slate-50 ${r.active ? "" : "opacity-50"}`}>
                  <td className="td font-semibold">
                    <Link className="text-brand-700 hover:underline" href={`/reports?tab=party&party=${r.id}`}>
                      {r.name}
                    </Link>
                    {!r.active && <span className="ml-2 text-xs text-slate-400">(បិទ)</span>}
                  </td>
                  <td className="td">{PARTY_TYPE_LABEL[r.type] ?? r.type}</td>
                  <td className="td num">{r.phone}</td>
                  <td className="td text-slate-600">{r.address}</td>
                  <td className="td num text-right text-emerald-700">{r.income ? fmtUSD(r.income) : "—"}</td>
                  <td className="td num text-right text-rose-600">{r.expense ? fmtUSD(r.expense) : "—"}</td>
                  <td className="td no-print whitespace-nowrap text-right">
                    {canManage && (
                      <>
                        <button className="btn-ghost btn-sm" onClick={() => open(r)}>
                          កែ
                        </button>{" "}
                        <button className="btn-ghost btn-sm !text-rose-600" onClick={() => setDel(r)}>
                          លុប
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <Empty text="មិនទាន់មានទិន្នន័យ" />}
        </div>
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "កែព័ត៌មានភាគី" : "បន្ថែមភាគីថ្មី"}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.submit(() => savePartyAction({ id: edit?.id, ...f }), () => setEdit(null));
          }}
        >
          <Field label="ឈ្មោះ *">
            <input className="input" required autoFocus value={f.name ?? ""} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="ប្រភេទ">
              <select className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
                {Object.entries(PARTY_TYPE_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="ទូរស័ព្ទ">
              <input className="input" value={f.phone ?? ""} onChange={(e) => setF({ ...f, phone: e.target.value })} />
            </Field>
          </div>
          <Field label="អាសយដ្ឋាន">
            <input className="input" value={f.address ?? ""} onChange={(e) => setF({ ...f, address: e.target.value })} />
          </Field>
          <Field label="កំណត់ចំណាំ">
            <input className="input" value={f.note ?? ""} onChange={(e) => setF({ ...f, note: e.target.value })} />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={!!f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> ប្រើប្រាស់
          </label>
          <FormError text={save.error} />
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button type="button" className="btn-ghost" onClick={() => setEdit(null)}>
              បោះបង់
            </button>
            <button className="btn-primary" disabled={save.pending}>
              {save.pending ? "កំពុងរក្សាទុក..." : "រក្សាទុក"}
            </button>
          </div>
        </form>
      </Modal>
      <ConfirmModal
        open={!!del}
        danger
        pending={rm.pending}
        title="លុបភាគី"
        text={del ? `លុប «${del.name}»? ${del.tx_count ? `ភាគីនេះមាន ${del.tx_count} ប្រតិបត្តិការ ប្រព័ន្ធនឹងរក្សាប្រតិបត្តិការទុក ប៉ុន្តែដកភាគីចេញ។` : ""}${rm.error ? "\n⚠ " + rm.error : ""}` : ""}
        confirmLabel="លុប"
        onClose={() => setDel(null)}
        onConfirm={() => rm.submit(() => deletePartyAction(del!.id), () => setDel(null), "បានលុប")}
      />
    </>
  );
}
