"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { saveTransactionAction } from "@/actions/transactions";
import { FormError, Field, Modal } from "@/components/modal";
import { parseNum, useSave } from "@/components/use-save";
import { fmtKHR, fmtUSD, toUSD } from "@/lib/format";
import type { Lookups, TxRow } from "@/lib/queries";

export type TxInitial = Partial<TxRow> & { type: "income" | "expense" };

export function TxFormModal({
  open,
  onClose,
  initial,
  lookups,
  rate,
  allowNoProject,
  today,
  lockType,
  names,
}: {
  open: boolean;
  onClose: () => void;
  initial: TxInitial | null;
  lookups: Lookups;
  rate: number;
  allowNoProject: boolean;
  today: string;
  lockType?: boolean;
  names?: { senders: string[]; receivers: string[] };
}) {
  const { pending, error, setError, submit } = useSave();
  const editing = !!initial?.id;
  const [type, setType] = useState<"income" | "expense">("expense");
  const [date, setDate] = useState(today);
  const [projectId, setProjectId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [currency, setCurrency] = useState<"USD" | "KHR">("USD");
  const [partyId, setPartyId] = useState("");
  const [amount, setAmount] = useState("");
  const [rateStr, setRateStr] = useState(String(rate));
  const [reference, setReference] = useState("");
  const [sender, setSender] = useState("");
  const [receiver, setReceiver] = useState("");
  const [description, setDescription] = useState("");
  const again = useRef(false);

  useEffect(() => {
    if (!open || !initial) return;
    setError(null);
    setType(initial.type);
    setDate(initial.tx_date || today);
    setProjectId(initial.project_id ? String(initial.project_id) : lookups.projects.length === 1 && !allowNoProject ? String(lookups.projects[0].id) : "");
    setCategoryId(initial.category_id ? String(initial.category_id) : "");
    setCurrency(initial.currency === "KHR" ? "KHR" : "USD");
    setPartyId(initial.party_id ? String(initial.party_id) : "");
    setAmount(initial.amount ? String(initial.amount) : "");
    setRateStr(String(initial.rate && initial.currency === "KHR" ? initial.rate : rate));
    setReference(initial.reference || "");
    setSender(initial.sender || "");
    setReceiver(initial.receiver || "");
    setDescription(initial.description || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial]);

  const cats = useMemo(() => lookups.categories.filter((c) => c.type === type && (c.active || String(c.id) === categoryId)), [lookups, type, categoryId]);
  const amt = parseNum(amount);
  const rt = parseNum(rateStr);
  const usd = amt && amt > 0 ? toUSD(amt, currency, rt && rt > 0 ? rt : rate) : 0;

  // ប្តូរប្រភេទ => សម្អាតក្រុមបើមិនត្រូវគ្នា
  useEffect(() => {
    if (categoryId && !lookups.categories.find((c) => String(c.id) === categoryId && c.type === type)) setCategoryId("");
  }, [type, categoryId, lookups.categories]);

  const send = () => {
    if (amt == null || Number.isNaN(amt)) return setError("សូមបញ្ចូលចំនួនទឹកប្រាក់ឲ្យត្រឹមត្រូវ");
    if (currency === "KHR" && (rt == null || Number.isNaN(rt) || rt <= 0)) return setError("សូមបញ្ចូលអត្រាប្តូរប្រាក់");
    submit(
      () =>
        saveTransactionAction({
          id: initial?.id,
          date,
          type,
          projectId: projectId ? Number(projectId) : null,
          categoryId: categoryId ? Number(categoryId) : (undefined as any),
          currency,
          partyId: partyId ? Number(partyId) : null,
          amount: amt,
          rate: rt && rt > 0 ? rt : null,
          reference,
          sender,
          receiver,
          description,
        }),
      () => {
        if (again.current && !editing) {
          setAmount("");
          setReference("");
          setSender("");
          setReceiver("");
          setDescription("");
          again.current = false;
        } else onClose();
      }
    );
  };

  return (
    <Modal open={open} onClose={onClose} title={editing ? `កែប្រតិបត្តិការ ${initial?.doc_no ?? ""}` : type === "income" ? "បន្ថែមចំណូល" : "បន្ថែមចំណាយ"}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <div className={lockType ? "hidden" : "grid grid-cols-2 gap-2"}>
          <button type="button" onClick={() => setType("income")} className={`rounded-lg border-2 px-3 py-2 text-sm font-bold transition ${type === "income" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-500"}`}>
            ⬇️ ចំណូល
          </button>
          <button type="button" onClick={() => setType("expense")} className={`rounded-lg border-2 px-3 py-2 text-sm font-bold transition ${type === "expense" ? "border-rose-500 bg-rose-50 text-rose-700" : "border-slate-200 text-slate-500"}`}>
            ⬆️ ចំណាយ
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="ថ្ងៃ *">
            <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} required />
          </Field>
          <Field label={allowNoProject ? "គម្រោង" : "គម្រោង *"}>
            <select className="input" value={projectId} onChange={(e) => setProjectId(e.target.value)} required={!allowNoProject}>
              <option value="">{allowNoProject ? "— ទូទៅ (គ្មានគម្រោង) —" : "— ជ្រើសរើសគម្រោង —"}</option>
              {lookups.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="ក្រុម *">
            <select className="input" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
              <option value="">— ជ្រើសរើសក្រុម —</option>
              {cats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="រូបិយប័ណ្ណ *">
            <div className="grid grid-cols-2 gap-2">
              {(["USD", "KHR"] as const).map((c) => (
                <button type="button" key={c} onClick={() => setCurrency(c)} className={`rounded-lg border-2 px-3 py-2 text-sm font-bold transition ${currency === c ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200 text-slate-500"}`}>
                  {c === "USD" ? "$ ដុល្លារ" : "៛ រៀល"}
                </button>
              ))}
            </div>
          </Field>
          <Field label={`ចំនួនទឹកប្រាក់ (${currency === "KHR" ? "៛ រៀល" : "$ ដុល្លារ"}) *`}>
            <input className="input num text-right text-base font-bold" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" required autoFocus={!editing} />
          </Field>
          {currency === "KHR" ? (
            <Field label="អត្រា (៛ ក្នុង $1) *" hint={usd ? `≈ ${fmtUSD(usd)}` : undefined}>
              <input className="input num text-right" inputMode="decimal" value={rateStr} onChange={(e) => setRateStr(e.target.value)} />
            </Field>
          ) : (
            <Field label="ស្មើនឹងរៀល" hint={`តាមអត្រា ៛${rate.toLocaleString("en-US")}`}>
              <input className="input num bg-slate-50 text-right" readOnly value={amt && amt > 0 ? fmtKHR(amt * rate) : ""} />
            </Field>
          )}
          <Field label="អតិថិជន / អ្នកផ្គត់ផ្គង់ / ជាង">
            <select className="input" value={partyId} onChange={(e) => setPartyId(e.target.value)}>
              <option value="">— មិនបញ្ជាក់ —</option>
              {lookups.parties
                .filter((p) => p.active || String(p.id) === partyId)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="លេខវិក្កយបត្រ / បង្កាន់ដៃ">
            <input className="input" value={reference} onChange={(e) => setReference(e.target.value)} maxLength={100} />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="គណនីអ្នកផ្ញើ" hint="ឈ្មោះ ឬលេខគណនី (ជ្រើសពីមុន ឬវាយថ្មី)">
            <input className="input" list="dl-senders" value={sender} onChange={(e) => setSender(e.target.value)} maxLength={120} placeholder="ឧ. ABA 000 123 456 — សុខា" />
          </Field>
          <Field label="គណនីអ្នកទទួល" hint="ឈ្មោះ ឬលេខគណនី (ជ្រើសពីមុន ឬវាយថ្មី)">
            <input className="input" list="dl-receivers" value={receiver} onChange={(e) => setReceiver(e.target.value)} maxLength={120} placeholder="ឧ. ACLEDA 012 345 678 — ដារា" />
          </Field>
          <datalist id="dl-senders">
            {(names?.senders ?? []).map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
          <datalist id="dl-receivers">
            {(names?.receivers ?? []).map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
        </div>
        <Field label="កំណត់ចំណាំ">
          <textarea className="input" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} />
        </Field>
        <FormError text={error} />
        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" className="btn-ghost" onClick={onClose}>
            បោះបង់
          </button>
          {!editing && (
            <button
              type="button"
              className="btn-ghost"
              disabled={pending}
              onClick={() => {
                again.current = true;
                send();
              }}
            >
              រក្សាទុក &amp; បន្ថែមថ្មី
            </button>
          )}
          <button className={type === "income" ? "btn-primary !bg-emerald-600 hover:!bg-emerald-700" : "btn-primary !bg-rose-600 hover:!bg-rose-700"} disabled={pending} onClick={() => (again.current = false)}>
            {pending ? "កំពុងរក្សាទុក..." : "រក្សាទុក"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
