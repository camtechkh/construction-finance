"use client";
import Link from "next/link";
import { useState } from "react";
import { deleteAccountAction, saveAccountAction } from "@/actions/masters";
import { ConfirmModal, Field, FormError, Modal } from "@/components/modal";
import { parseNum, useSave } from "@/components/use-save";
import { Empty } from "@/components/ui";
import { ACCOUNT_TYPE_LABEL, fmtMoney } from "@/lib/format";
import type { AccountRow } from "@/lib/queries";

export function AccountsView({ rows, canManage, canReport }: { rows: AccountRow[]; canManage: boolean; canReport: boolean }) {
  const [edit, setEdit] = useState<Partial<AccountRow> | null>(null);
  const [del, setDel] = useState<AccountRow | null>(null);
  const [f, setF] = useState<any>({});
  const save = useSave();
  const rm = useSave();

  const open = (a: Partial<AccountRow>) => {
    save.setError(null);
    setF({ name: a.name || "", type: a.type || "cash", currency: a.currency || "USD", opening: a.opening_balance != null ? String(a.opening_balance) : "0", active: a.active ?? true, note: a.note || "" });
    setEdit(a);
  };
  const send = () => {
    const ob = parseNum(f.opening);
    if (ob == null || Number.isNaN(ob)) return save.setError("សមតុល្យដើមមិនត្រឹមត្រូវ");
    save.submit(() => saveAccountAction({ id: edit?.id, name: f.name, type: f.type, currency: f.currency, opening_balance: ob, active: f.active, note: f.note }), () => setEdit(null));
  };
  const totalUSD = rows.filter((r) => r.currency === "USD" && r.active).reduce((a, r) => a + r.balance, 0);
  const totalKHR = rows.filter((r) => r.currency === "KHR" && r.active).reduce((a, r) => a + r.balance, 0);

  return (
    <>
      <div className="no-print mb-3 flex flex-wrap items-center gap-3">
        {canManage && (
          <button className="btn-primary" onClick={() => open({})}>
            ＋ គណនីថ្មី
          </button>
        )}
        <div className="ml-auto text-sm text-slate-600">
          សរុបដុល្លារ៖ <b className="num">{fmtMoney(totalUSD, "USD")}</b> · សរុបរៀល៖ <b className="num">{fmtMoney(totalKHR, "KHR")}</b>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((a) => (
          <div key={a.id} className={`card p-4 ${a.active ? "" : "opacity-60"}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-bold text-brand-950">{a.name}</div>
                <div className="text-xs text-slate-500">
                  {ACCOUNT_TYPE_LABEL[a.type] ?? a.type} · {a.currency}
                  {!a.active && " · បិទ"}
                </div>
              </div>
              <span className="badge bg-brand-50 text-brand-700">{a.tx_count} ប្រតិបត្តិការ</span>
            </div>
            <div className={`num mt-3 text-2xl font-bold ${a.balance < 0 ? "text-rose-600" : "text-brand-950"}`}>{fmtMoney(a.balance, a.currency)}</div>
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-slate-600">
              <dt>សមតុល្យដើម</dt>
              <dd className="num text-right">{fmtMoney(a.opening_balance, a.currency)}</dd>
              <dt>ចំណូល</dt>
              <dd className="num text-right text-emerald-700">+{fmtMoney(a.income, a.currency)}</dd>
              <dt>ចំណាយ</dt>
              <dd className="num text-right text-rose-600">−{fmtMoney(a.expense, a.currency)}</dd>
              <dt>ផ្ទេរចូល / ចេញ</dt>
              <dd className="num text-right">
                +{fmtMoney(a.transfer_in, a.currency)} / −{fmtMoney(a.transfer_out, a.currency)}
              </dd>
            </dl>
            {a.note && <p className="mt-2 text-xs text-slate-500">{a.note}</p>}
            <div className="no-print mt-3 flex gap-2 border-t border-slate-100 pt-3">
              {canReport && (
                <Link className="btn-ghost btn-sm flex-1" href={`/reports?tab=ledger&account=${a.id}`}>
                  សៀវភៅគណនី
                </Link>
              )}
              {canManage && (
                <>
                  <button className="btn-ghost btn-sm" onClick={() => open(a)}>
                    កែ
                  </button>
                  <button className="btn-ghost btn-sm !text-rose-600" onClick={() => setDel(a)}>
                    លុប
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
      {!rows.length && (
        <div className="card">
          <Empty text="មិនទាន់មានគណនី" />
        </div>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "កែគណនី" : "បន្ថែមគណនីថ្មី"}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <Field label="ឈ្មោះគណនី *">
            <input className="input" required value={f.name ?? ""} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="ប្រភេទ">
              <select className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
                <option value="cash">សាច់ប្រាក់</option>
                <option value="bank">ធនាគារ</option>
                <option value="wallet">កាបូបអេឡិចត្រូនិក</option>
              </select>
            </Field>
            <Field label="រូបិយប័ណ្ណ" hint={edit?.id && (edit.tx_count ?? 0) > 0 ? "មិនអាចប្តូរបាន ព្រោះមានប្រតិបត្តិការរួចហើយ" : undefined}>
              <select className="input" value={f.currency} disabled={!!edit?.id && (edit.tx_count ?? 0) > 0} onChange={(e) => setF({ ...f, currency: e.target.value })}>
                <option value="USD">USD ($)</option>
                <option value="KHR">KHR (៛)</option>
              </select>
            </Field>
          </div>
          <Field label="សមតុល្យដើម">
            <input className="input num text-right" inputMode="decimal" value={f.opening ?? ""} onChange={(e) => setF({ ...f, opening: e.target.value })} />
          </Field>
          <Field label="កំណត់ចំណាំ">
            <input className="input" value={f.note ?? ""} onChange={(e) => setF({ ...f, note: e.target.value })} />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={!!f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> ប្រើប្រាស់ (បើបិទ នឹងមិនបង្ហាញពេលកត់ត្រាថ្មី)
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
        title="លុបគណនី"
        text={del ? `លុបគណនី «${del.name}»? (អាចលុបបានតែគណនីដែលគ្មានប្រតិបត្តិការ)${rm.error ? "\n⚠ " + rm.error : ""}` : ""}
        confirmLabel="លុប"
        onClose={() => setDel(null)}
        onConfirm={() => rm.submit(() => deleteAccountAction(del!.id), () => setDel(null), "បានលុបគណនី")}
      />
    </>
  );
}
