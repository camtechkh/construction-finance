"use client";
import { useState } from "react";
import { deleteRateAction, saveRateAction } from "@/actions/masters";
import { Field, FormError } from "@/components/modal";
import { parseNum, useSave } from "@/components/use-save";
import { Empty } from "@/components/ui";
import { fmtDate } from "@/lib/format";

export function RatesView({ rows, today }: { rows: { id: number; rate_date: string; rate: number; by: string | null }[]; today: string }) {
  const [date, setDate] = useState(today);
  const [rate, setRate] = useState(String(rows[0]?.rate ?? 4100));
  const save = useSave();
  const rm = useSave();
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <form
        className="card space-y-4 p-5 lg:col-span-1"
        onSubmit={(e) => {
          e.preventDefault();
          const r = parseNum(rate);
          if (r == null || Number.isNaN(r)) return save.setError("អត្រាមិនត្រឹមត្រូវ");
          save.submit(() => saveRateAction({ date, rate: r }));
        }}
      >
        <h2 className="font-bold text-brand-950">កំណត់អត្រាថ្មី</h2>
        <p className="text-sm text-slate-500">អត្រាចុងក្រោយ ត្រូវបានប្រើជាលំនាំដើមពេលកត់ត្រាប្រតិបត្តិការជារៀល។ ប្រតិបត្តិការដែលបានកត់រួច រក្សាអត្រាដើមរបស់វា។</p>
        <Field label="ថ្ងៃ">
          <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} required />
        </Field>
        <Field label="រៀល ក្នុង $1">
          <input className="input num text-right text-lg font-bold" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} required />
        </Field>
        <FormError text={save.error} />
        <button className="btn-primary" disabled={save.pending}>
          រក្សាទុក
        </button>
      </form>
      <div className="card overflow-hidden lg:col-span-2">
        <table className="w-full">
          <thead>
            <tr>
              <th className="th">ថ្ងៃ</th>
              <th className="th text-right">៛ / $1</th>
              <th className="th">កត់ត្រាដោយ</th>
              <th className="th" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="td num">{fmtDate(r.rate_date)}</td>
                <td className="td num text-right font-bold">{r.rate.toLocaleString("en-US")}</td>
                <td className="td text-slate-600">{r.by}</td>
                <td className="td text-right">
                  <button className="btn-ghost btn-sm !text-rose-600" disabled={rm.pending} onClick={() => rm.submit(() => deleteRateAction(r.id), undefined, "បានលុប")}>
                    លុប
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <Empty />}
        {rm.error && <div className="p-3"><FormError text={rm.error} /></div>}
      </div>
    </div>
  );
}
