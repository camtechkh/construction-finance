"use client";
import { useState } from "react";
import { saveOpeningBalanceAction } from "@/actions/masters";
import { Field, FormError } from "@/components/modal";
import { parseNum, useSave } from "@/components/use-save";

export function OpeningForm({ usd, khr }: { usd: number; khr: number }) {
  const [u, setU] = useState(String(usd));
  const [k, setK] = useState(String(khr));
  const a = useSave();
  const send = async (cur: "USD" | "KHR", v: string) => {
    const n = parseNum(v);
    if (n == null || Number.isNaN(n)) return a.setError("ចំនួនមិនត្រឹមត្រូវ");
    a.submit(() => saveOpeningBalanceAction(cur, n), undefined, `បានកំណត់សមតុល្យដើម ${cur}`);
  };
  return (
    <div className="no-print card mt-4 p-5">
      <h2 className="font-bold text-brand-950">កំណត់សមតុល្យដើម (លុយមានស្រាប់មុនចាប់ផ្តើមប្រើប្រព័ន្ធ)</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Field label="សមតុល្យដើម ដុល្លារ ($)">
          <div className="flex gap-2">
            <input className="input num text-right" inputMode="decimal" value={u} onChange={(e) => setU(e.target.value)} />
            <button className="btn-primary" disabled={a.pending} onClick={() => send("USD", u)}>រក្សាទុក</button>
          </div>
        </Field>
        <Field label="សមតុល្យដើម រៀល (៛)">
          <div className="flex gap-2">
            <input className="input num text-right" inputMode="decimal" value={k} onChange={(e) => setK(e.target.value)} />
            <button className="btn-primary" disabled={a.pending} onClick={() => send("KHR", k)}>រក្សាទុក</button>
          </div>
        </Field>
      </div>
      <div className="mt-2"><FormError text={a.error} /></div>
    </div>
  );
}
