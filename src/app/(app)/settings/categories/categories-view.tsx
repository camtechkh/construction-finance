"use client";
import { useState } from "react";
import { deleteCategoryAction, saveCategoryAction } from "@/actions/masters";
import { ConfirmModal, Field, FormError, Modal } from "@/components/modal";
import { useSave } from "@/components/use-save";

type Row = { id: number; type: "income" | "expense"; name: string; color: string; active: boolean; tx_count: number };

export function CategoriesView({ rows }: { rows: Row[] }) {
  const [edit, setEdit] = useState<Partial<Row> | null>(null);
  const [del, setDel] = useState<Row | null>(null);
  const [f, setF] = useState<any>({});
  const save = useSave();
  const rm = useSave();
  const open = (r: Partial<Row>) => {
    save.setError(null);
    setF({ type: r.type || "expense", name: r.name || "", color: r.color || "#64748b", active: r.active ?? true });
    setEdit(r);
  };
  const Group = ({ type, title }: { type: "income" | "expense"; title: string }) => (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <h2 className="font-bold text-brand-950">{title}</h2>
        <button className="btn-primary btn-sm" onClick={() => open({ type })}>
          ＋ បន្ថែម
        </button>
      </div>
      <ul className="divide-y divide-slate-100">
        {rows
          .filter((r) => r.type === type)
          .map((r) => (
            <li key={r.id} className={`flex items-center gap-3 px-4 py-2.5 ${r.active ? "" : "opacity-50"}`}>
              <i className="h-4 w-4 rounded" style={{ background: r.color }} />
              <span className="flex-1 font-semibold">
                {r.name}
                {!r.active && <span className="ml-2 text-xs font-normal text-slate-400">(បិទ)</span>}
              </span>
              <span className="text-xs text-slate-500">{r.tx_count} ប្រតិបត្តិការ</span>
              <button className="btn-ghost btn-sm" onClick={() => open(r)}>
                កែ
              </button>
              <button className="btn-ghost btn-sm !text-rose-600" onClick={() => setDel(r)}>
                លុប
              </button>
            </li>
          ))}
      </ul>
    </div>
  );
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        <Group type="expense" title="⬆️ ក្រុមចំណាយ" />
        <Group type="income" title="⬇️ ក្រុមចំណូល" />
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "កែក្រុម" : "បន្ថែមក្រុមថ្មី"}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.submit(() => saveCategoryAction({ id: edit?.id, ...f }), () => setEdit(null));
          }}
        >
          <Field label="ប្រភេទ" hint={edit?.id && (edit.tx_count ?? 0) > 0 ? "មិនអាចប្តូរបាន ព្រោះមានប្រតិបត្តិការរួចហើយ" : undefined}>
            <select className="input" value={f.type} disabled={!!edit?.id && (edit.tx_count ?? 0) > 0} onChange={(e) => setF({ ...f, type: e.target.value })}>
              <option value="expense">ចំណាយ</option>
              <option value="income">ចំណូល</option>
            </select>
          </Field>
          <Field label="ឈ្មោះក្រុម *">
            <input className="input" required autoFocus value={f.name ?? ""} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </Field>
          <Field label="ពណ៌">
            <input type="color" className="h-10 w-20 cursor-pointer rounded border border-slate-300" value={f.color} onChange={(e) => setF({ ...f, color: e.target.value })} />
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
              រក្សាទុក
            </button>
          </div>
        </form>
      </Modal>
      <ConfirmModal
        open={!!del}
        danger
        pending={rm.pending}
        title="លុបក្រុម"
        text={del ? `លុបក្រុម «${del.name}»? (មិនអាចលុបបានទេ បើមានប្រតិបត្តិការប្រើរួចហើយ — អាចបិទវាជំនួសវិញ)${rm.error ? "\n⚠ " + rm.error : ""}` : ""}
        confirmLabel="លុប"
        onClose={() => setDel(null)}
        onConfirm={() => rm.submit(() => deleteCategoryAction(del!.id), () => setDel(null), "បានលុបក្រុម")}
      />
    </>
  );
}
