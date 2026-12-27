"use client";
import { useState } from "react";
import { saveSettingsAction } from "@/actions/masters";
import { Field, FormError } from "@/components/modal";
import { useSave } from "@/components/use-save";

export function GeneralForm({ initial }: { initial: Record<string, string> }) {
  const [f, setF] = useState(initial);
  const { pending, error, submit } = useSave();
  const set = (k: string) => (e: React.ChangeEvent<any>) => setF({ ...f, [k]: e.target.value });
  return (
    <form
      className="card max-w-3xl space-y-5 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        submit(() => saveSettingsAction(f as any));
      }}
    >
      <h2 className="font-bold text-brand-950">ព័ត៌មានក្រុមហ៊ុន (បង្ហាញលើរបាយការណ៍)</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="ឈ្មោះក្រុមហ៊ុន *" className="sm:col-span-2">
          <input className="input" required value={f.company_name} onChange={set("company_name")} />
        </Field>
        <Field label="អាសយដ្ឋាន" className="sm:col-span-2">
          <input className="input" value={f.company_address} onChange={set("company_address")} />
        </Field>
        <Field label="ទូរស័ព្ទ">
          <input className="input" value={f.company_phone} onChange={set("company_phone")} />
        </Field>
        <Field label="អ៊ីមែល">
          <input className="input" value={f.company_email} onChange={set("company_email")} />
        </Field>
        <Field label="Logo (URL រូបភាព)" className="sm:col-span-2">
          <input className="input" placeholder="https://..." value={f.company_logo} onChange={set("company_logo")} />
        </Field>
        <Field label="បាតទំព័ររបាយការណ៍" className="sm:col-span-2">
          <input className="input" value={f.report_footer} onChange={set("report_footer")} />
        </Field>
      </div>
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
        <h3 className="font-bold text-amber-900">🔒 ការចាក់សោរយៈពេលគណនេយ្យ</h3>
        <p className="mb-3 mt-1 text-sm text-amber-800">ប្រតិបត្តិការនៅថ្ងៃ ឬមុនថ្ងៃដែលបានកំណត់ នឹងមិនអាចបន្ថែម កែ ឬលុបបានទេ (លើកលែងតែ Admin)។ ទុកទទេ = មិនចាក់សោ។</p>
        <Field label="ចាក់សោរដល់ថ្ងៃ">
          <input type="date" className="input !w-[180px]" value={f.lock_date} onChange={set("lock_date")} />
        </Field>
      </div>
      <FormError text={error} />
      <div>
        <button className="btn-primary" disabled={pending}>
          {pending ? "កំពុងរក្សាទុក..." : "រក្សាទុកការកំណត់"}
        </button>
      </div>
    </form>
  );
}
