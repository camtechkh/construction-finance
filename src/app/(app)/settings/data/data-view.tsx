"use client";
import { useRef, useState } from "react";
import { importExcelAction, resetTransactionsAction } from "@/actions/data";
import { Field, FormError } from "@/components/modal";
import { useSave } from "@/components/use-save";

export function DataView({ counts, canBackup, canReset }: { counts: { tx: number; projects: number; transfers: number }; canBackup: boolean; canReset: boolean }) {
  const file = useRef<HTMLInputElement>(null);
  const imp = useSave();
  const rs = useSave();
  const [result, setResult] = useState<{ ok: number; errors: string[]; errorCount: number } | null>(null);
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="card space-y-3 p-5 lg:col-span-2">
        <h2 className="font-bold text-brand-950">📊 ស្ថានភាពទិន្នន័យ</h2>
        <div className="flex flex-wrap gap-6 text-sm">
          <div>ប្រតិបត្តិការ៖ <b className="num">{counts.tx}</b></div>
          <div>គម្រោង៖ <b className="num">{counts.projects}</b></div>
          <div>ការផ្ទេរលុយ៖ <b className="num">{counts.transfers}</b></div>
        </div>
      </div>

      <div className="card space-y-3 p-5">
        <h2 className="font-bold text-brand-950">⬆️ នាំចូលពី Excel</h2>
        <p className="text-sm text-slate-600">ប្រើទម្រង់ដូចឯកសារ Excel ដើម (ជួរ៖ ថ្ងៃ, លេខវិក្កយបត្រ, គម្រោង, ប្រភេទ, ក្រុម, រូបិយប័ណ្ណ, ចំនួន, អត្រា, កំណត់ចំណាំ)។ គម្រោង និងក្រុមថ្មី នឹងត្រូវបង្កើតដោយស្វ័យប្រវត្តិ។</p>
        <a className="btn-ghost inline-flex" href="/api/template">
          ⬇ ទាញយកគំរូ Excel
        </a>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData();
            const f = file.current?.files?.[0];
            if (f) fd.set("file", f);
            setResult(null);
            imp.submit(
              () => importExcelAction(fd) as any,
              (d: any) => {
                setResult(d);
                if (file.current) file.current.value = "";
              },
              ""
            );
          }}
        >
          <input ref={file} type="file" accept=".xlsx" className="input" required />
          <FormError text={imp.error} />
          <button className="btn-primary" disabled={imp.pending}>
            {imp.pending ? "កំពុងនាំចូល..." : "នាំចូល"}
          </button>
        </form>
        {result && (
          <div className={`rounded-lg p-3 text-sm ${result.errorCount ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-800"}`}>
            <div className="font-bold">នាំចូលបាន {result.ok} ជួរ{result.errorCount ? ` · មានកំហុស ${result.errorCount} ជួរ` : " ✓"}</div>
            {result.errors.length > 0 && (
              <ul className="mt-2 list-disc pl-5 text-xs">
                {result.errors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <div className="space-y-4">
        {canBackup && (
          <div className="card space-y-3 p-5">
            <h2 className="font-bold text-brand-950">💾 Backup ទិន្នន័យ</h2>
            <p className="text-sm text-slate-600">ទាញយកទិន្នន័យទាំងអស់ជាឯកសារ JSON (មិនរួមពាក្យសម្ងាត់)។ គួរធ្វើជាប្រចាំ។ Neon ក៏មាន point-in-time restore ផងដែរ។</p>
            <a className="btn-primary inline-flex" href="/api/backup">
              ⬇ ទាញយក Backup (JSON)
            </a>
          </div>
        )}
        {canReset && (
          <div className="card space-y-3 border-rose-200 p-5">
            <h2 className="font-bold text-rose-700">⚠️ លុបប្រតិបត្តិការទាំងអស់</h2>
            <p className="text-sm text-slate-600">សម្រាប់សម្អាតទិន្នន័យសាកល្បងមុនចាប់ផ្តើមប្រើពិតប្រាកដ។ គម្រោង គណនី ក្រុម និងអ្នកប្រើនៅដដែល។ <b>មិនអាចត្រឡប់វិញបានទេ។</b></p>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                rs.submit(() => resetTransactionsAction(pw, confirm), () => (setPw(""), setConfirm("")), "បានលុបប្រតិបត្តិការទាំងអស់");
              }}
            >
              <Field label="ពាក្យសម្ងាត់របស់អ្នក">
                <input type="password" className="input" required value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
              </Field>
              <Field label="វាយពាក្យ «លុបទាំងអស់» ដើម្បីបញ្ជាក់">
                <input className="input" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              </Field>
              <FormError text={rs.error} />
              <button className="btn-danger" disabled={rs.pending}>
                លុបប្រតិបត្តិការទាំងអស់
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
