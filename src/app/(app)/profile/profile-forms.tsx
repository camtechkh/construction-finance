"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { changePasswordAction, updateProfileAction } from "@/actions/auth";
import { Field, FormError } from "@/components/modal";
import { useSave } from "@/components/use-save";

export function ProfileForms({ name, email, phone, forced }: { name: string; email: string; phone: string; forced: boolean }) {
  const router = useRouter();
  const [p, setP] = useState({ name, email, phone });
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const a = useSave();
  const b = useSave();
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <form
        className="card space-y-4 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          b.submit(() => changePasswordAction(pw), () => {
            setPw({ current: "", next: "", confirm: "" });
            router.replace("/dashboard");
            router.refresh();
          }, "បានប្តូរពាក្យសម្ងាត់");
        }}
      >
        <h2 className="font-bold text-brand-950">ប្តូរពាក្យសម្ងាត់</h2>
        <Field label="ពាក្យសម្ងាត់បច្ចុប្បន្ន">
          <input type="password" className="input" required autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
        </Field>
        <Field label="ពាក្យសម្ងាត់ថ្មី" hint="យ៉ាងតិច ៦ តួអក្សរ">
          <input type="password" className="input" required autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
        </Field>
        <Field label="បញ្ជាក់ពាក្យសម្ងាត់ថ្មី">
          <input type="password" className="input" required autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
        </Field>
        <FormError text={b.error} />
        <button className="btn-primary" disabled={b.pending}>
          {b.pending ? "កំពុងរក្សាទុក..." : "ប្តូរពាក្យសម្ងាត់"}
        </button>
        {forced && <p className="text-xs text-slate-500">ការប្តូរពាក្យសម្ងាត់នឹងចេញពីឧបករណ៍ផ្សេងៗទាំងអស់។</p>}
      </form>
      <form
        className="card space-y-4 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          a.submit(() => updateProfileAction(p), () => router.refresh());
        }}
      >
        <h2 className="font-bold text-brand-950">ព័ត៌មានផ្ទាល់ខ្លួន</h2>
        <Field label="ឈ្មោះពេញ *">
          <input className="input" required value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />
        </Field>
        <Field label="អ៊ីមែល">
          <input className="input" value={p.email} onChange={(e) => setP({ ...p, email: e.target.value })} />
        </Field>
        <Field label="ទូរស័ព្ទ">
          <input className="input" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} />
        </Field>
        <FormError text={a.error} />
        <button className="btn-ghost" disabled={a.pending}>
          រក្សាទុក
        </button>
      </form>
    </div>
  );
}
