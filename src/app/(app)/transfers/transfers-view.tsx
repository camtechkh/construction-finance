"use client";
import { useState } from "react";
import { createTransferAction, deleteTransferAction } from "@/actions/transfers";
import { ConfirmModal, Field, FormError, Modal } from "@/components/modal";
import { parseNum, useSave } from "@/components/use-save";
import { Empty } from "@/components/ui";
import { fmtDate, fmtMoney } from "@/lib/format";

type Row = { id: number; doc_no: string; tx_date: string; from_amount: number; to_amount: number; note: string | null; from_name: string; from_cur: string; to_name: string; to_cur: string };

export function TransfersView({ rows, accounts, canManage, today }: { rows: Row[]; accounts: { id: number; name: string; currency: string; active: boolean }[]; canManage: boolean; today: string }) {
  const [open, setOpen] = useState(false);
  const [del, setDel] = useState<Row | null>(null);
  const [f, setF] = useState({ date: today, from: "", to: "", amount: "", toAmount: "", note: "" });
  const save = useSave();
  const rm = useSave();
  const act = accounts.filter((a) => a.active);
  const fa = accounts.find((a) => String(a.id) === f.from);
  const ta = accounts.find((a) => String(a.id) === f.to);
  const cross = !!fa && !!ta && fa.currency !== ta.currency;

  const send = () => {
    const amt = parseNum(f.amount);
    const to = cross ? parseNum(f.toAmount) : null;
    if (amt == null || Number.isNaN(amt)) return save.setError("សូមបញ្ចូលចំនួនទឹកប្រាក់");
    if (cross && (to == null || Number.isNaN(to))) return save.setError("សូមបញ្ចូលចំនួនទឹកប្រាក់ដែលទទួលបាន");
    save.submit(
      () => createTransferAction({ date: f.date, fromAccountId: Number(f.from) || (undefined as any), toAccountId: Number(f.to) || (undefined as any), fromAmount: amt, toAmount: to, note: f.note }),
      () => {
        setOpen(false);
        setF({ ...f, amount: "", toAmount: "", note: "" });
      },
      "បានផ្ទេរលុយដោយជោគជ័យ"
    );
  };

  return (
    <>
      {canManage && (
        <div className="no-print mb-3">
          <button
            className="btn-primary"
            onClick={() => {
              save.setError(null);
              setOpen(true);
            }}
          >
            ＋ ផ្ទេរលុយថ្មី
          </button>
        </div>
      )}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead>
              <tr>
                <th className="th">ថ្ងៃ</th>
                <th className="th">លេខឯកសារ</th>
                <th className="th">ពីគណនី</th>
                <th className="th">ទៅគណនី</th>
                <th className="th text-right">ចំនួនចេញ</th>
                <th className="th text-right">ចំនួនចូល</th>
                <th className="th">កំណត់ចំណាំ</th>
                {canManage && <th className="th no-print" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="td num whitespace-nowrap">{fmtDate(r.tx_date)}</td>
                  <td className="td num text-xs font-semibold">{r.doc_no}</td>
                  <td className="td">{r.from_name}</td>
                  <td className="td">{r.to_name}</td>
                  <td className="td num text-right font-semibold text-rose-600">−{fmtMoney(r.from_amount, r.from_cur)}</td>
                  <td className="td num text-right font-semibold text-emerald-700">+{fmtMoney(r.to_amount, r.to_cur)}</td>
                  <td className="td text-slate-600">{r.note}</td>
                  {canManage && (
                    <td className="td no-print text-right">
                      <button className="btn-ghost btn-sm !text-rose-600" onClick={() => setDel(r)}>
                        លុប
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <Empty text="មិនទាន់មានការផ្ទេរលុយ" />}
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="ផ្ទេរលុយរវាងគណនី">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <Field label="ថ្ងៃ *">
            <input type="date" className="input" required value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="ពីគណនី *">
              <select className="input" required value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })}>
                <option value="">— ជ្រើសរើស —</option>
                {act.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="ទៅគណនី *">
              <select className="input" required value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })}>
                <option value="">— ជ្រើសរើស —</option>
                {act.filter((a) => String(a.id) !== f.from).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label={`ចំនួនទឹកប្រាក់ចេញ ${fa ? `(${fa.currency})` : ""} *`}>
            <input className="input num text-right text-base font-bold" inputMode="decimal" required value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} placeholder="0.00" />
          </Field>
          {cross && (
            <Field label={`ចំនួនទឹកប្រាក់ទទួលបាន (${ta!.currency}) *`} hint="គណនីមានរូបិយប័ណ្ណខុសគ្នា សូមបញ្ចូលចំនួនពិតដែលបានទទួល">
              <input className="input num text-right" inputMode="decimal" value={f.toAmount} onChange={(e) => setF({ ...f, toAmount: e.target.value })} />
            </Field>
          )}
          <Field label="កំណត់ចំណាំ">
            <input className="input" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
          </Field>
          <FormError text={save.error} />
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
              បោះបង់
            </button>
            <button className="btn-primary" disabled={save.pending}>
              {save.pending ? "កំពុងដំណើរការ..." : "ផ្ទេរលុយ"}
            </button>
          </div>
        </form>
      </Modal>
      <ConfirmModal
        open={!!del}
        danger
        pending={rm.pending}
        title="លុបការផ្ទេរលុយ"
        text={del ? `លុប ${del.doc_no} (${fmtMoney(del.from_amount, del.from_cur)})? សមតុល្យគណនីនឹងត្រូវកែតម្រូវវិញ។${rm.error ? "\n⚠ " + rm.error : ""}` : ""}
        confirmLabel="លុប"
        onClose={() => setDel(null)}
        onConfirm={() => rm.submit(() => deleteTransferAction(del!.id), () => setDel(null), "បានលុបការផ្ទេរលុយ")}
      />
    </>
  );
}
