"use client";
import { useEffect, useState } from "react";
import { saveProjectAction } from "@/actions/masters";
import { Field, FormError, Modal } from "@/components/modal";
import { parseNum, useSave } from "@/components/use-save";
import { fmtUSD } from "@/lib/format";

export type ProjectInitial = {
  id?: number;
  code?: string | null;
  name?: string;
  client_name?: string | null;
  location?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  status?: string;
  budget?: number;
  contract_value?: number;
  notes?: string | null;
  budgets?: Record<number, number>;
};

export function ProjectFormModal({
  open,
  onClose,
  initial,
  expenseCategories,
}: {
  open: boolean;
  onClose: () => void;
  initial: ProjectInitial | null;
  expenseCategories: { id: number; name: string }[];
}) {
  const { pending, error, setError, submit } = useSave();
  const [f, setF] = useState<any>({});
  const [b, setB] = useState<Record<number, string>>({});

  useEffect(() => {
    if (!open || !initial) return;
    setError(null);
    setF({
      code: initial.code || "",
      name: initial.name || "",
      client_name: initial.client_name || "",
      location: initial.location || "",
      start_date: initial.start_date || "",
      end_date: initial.end_date || "",
      status: initial.status || "active",
      budget: initial.budget ? String(initial.budget) : "",
      contract_value: initial.contract_value ? String(initial.contract_value) : "",
      notes: initial.notes || "",
    });
    setB(Object.fromEntries(expenseCategories.map((c) => [c.id, initial.budgets?.[c.id] ? String(initial.budgets[c.id]) : ""])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial]);

  const set = (k: string) => (e: React.ChangeEvent<any>) => setF((s: any) => ({ ...s, [k]: e.target.value }));
  const sum = Object.values(b).reduce((a, v) => a + (parseNum(v) || 0), 0);

  const send = () => {
    const budget = parseNum(f.budget || "0");
    const cv = parseNum(f.contract_value || "0");
    if (Number.isNaN(budget) || Number.isNaN(cv)) return setError("ថវិកា ឬតម្លៃកិច្ចសន្យាមិនត្រឹមត្រូវ");
    const budgets = expenseCategories.map((c) => ({ categoryId: c.id, amount: parseNum(b[c.id] || "0") ?? 0 }));
    if (budgets.some((x) => Number.isNaN(x.amount))) return setError("ថវិកាតាមក្រុមមិនត្រឹមត្រូវ");
    submit(
      () =>
        saveProjectAction({
          id: initial?.id,
          code: f.code,
          name: f.name,
          client_name: f.client_name,
          location: f.location,
          start_date: f.start_date,
          end_date: f.end_date,
          status: f.status,
          budget: budget ?? 0,
          contract_value: cv ?? 0,
          notes: f.notes,
          budgets,
        }),
      onClose
    );
  };

  return (
    <Modal open={open} onClose={onClose} wide title={initial?.id ? "កែគម្រោង" : "បង្កើតគម្រោងថ្មី"}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="កូដគម្រោង">
            <input className="input" value={f.code ?? ""} onChange={set("code")} placeholder="P-003" />
          </Field>
          <Field label="ឈ្មោះគម្រោង *" className="sm:col-span-2">
            <input className="input" value={f.name ?? ""} onChange={set("name")} required autoFocus />
          </Field>
          <Field label="ម្ចាស់ការ / អតិថិជន">
            <input className="input" value={f.client_name ?? ""} onChange={set("client_name")} />
          </Field>
          <Field label="ទីតាំង">
            <input className="input" value={f.location ?? ""} onChange={set("location")} />
          </Field>
          <Field label="ស្ថានភាព">
            <select className="input" value={f.status ?? "active"} onChange={set("status")}>
              <option value="planning">រៀបចំផែនការ</option>
              <option value="active">កំពុងដំណើរការ</option>
              <option value="on_hold">ផ្អាក</option>
              <option value="completed">បានបញ្ចប់</option>
              <option value="cancelled">បោះបង់</option>
            </select>
          </Field>
          <Field label="ថ្ងៃចាប់ផ្តើម">
            <input type="date" className="input" value={f.start_date ?? ""} onChange={set("start_date")} />
          </Field>
          <Field label="ថ្ងៃបញ្ចប់ (ប៉ាន់ស្មាន)">
            <input type="date" className="input" value={f.end_date ?? ""} onChange={set("end_date")} />
          </Field>
          <div />
          <Field label="តម្លៃកិច្ចសន្យា ($)" hint="ចំណូលដែលរំពឹងទុកពីអតិថិជន">
            <input className="input num text-right" inputMode="decimal" value={f.contract_value ?? ""} onChange={set("contract_value")} placeholder="0.00" />
          </Field>
          <Field label="ថវិកាសរុប ($)" hint={sum > 0 ? `ថវិកាតាមក្រុមសរុប ${fmtUSD(sum)} (ទុកទទេ = ប្រើចំនួននេះ)` : "ថវិកាចំណាយអតិបរមា"}>
            <input className="input num text-right" inputMode="decimal" value={f.budget ?? ""} onChange={set("budget")} placeholder="0.00" />
          </Field>
        </div>
        <details className="rounded-lg border border-slate-200 p-3" open={sum > 0}>
          <summary className="cursor-pointer text-sm font-bold text-brand-950">ថវិកាតាមក្រុមចំណាយ (ជម្រើស)</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {expenseCategories.map((c) => (
              <Field key={c.id} label={c.name}>
                <input className="input num text-right" inputMode="decimal" placeholder="0.00" value={b[c.id] ?? ""} onChange={(e) => setB((s) => ({ ...s, [c.id]: e.target.value }))} />
              </Field>
            ))}
          </div>
        </details>
        <Field label="កំណត់ចំណាំ">
          <textarea className="input" rows={2} value={f.notes ?? ""} onChange={set("notes")} />
        </Field>
        <FormError text={error} />
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" className="btn-ghost" onClick={onClose}>
            បោះបង់
          </button>
          <button className="btn-primary" disabled={pending}>
            {pending ? "កំពុងរក្សាទុក..." : "រក្សាទុក"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
