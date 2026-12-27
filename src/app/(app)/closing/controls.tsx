"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { closeBooksAction } from "@/actions/masters";
import { ConfirmModal } from "@/components/modal";
import { useSave } from "@/components/use-save";
import { fmtDate } from "@/lib/format";

export function PeriodPicker({ from, to }: { from: string; to: string }) {
  const router = useRouter();
  const [f, setF] = useState(from);
  const [t, setT] = useState(to);
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (f && t) router.push(`/closing?from=${f}&to=${t}`);
      }}
    >
      <div>
        <label className="label">ពីថ្ងៃ</label>
        <input type="date" className="input !w-[170px]" value={f} onChange={(e) => setF(e.target.value)} required />
      </div>
      <div>
        <label className="label">ដល់ថ្ងៃ</label>
        <input type="date" className="input !w-[170px]" value={t} onChange={(e) => setT(e.target.value)} required />
      </div>
      <button className="btn-primary">មើលចន្លោះនេះ</button>
    </form>
  );
}

export function CloseControls({ to, lock }: { to: string; lock: string }) {
  const [open, setOpen] = useState<"close" | "reopen" | null>(null);
  const a = useSave();
  const router = useRouter();
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {to !== lock && (
          <button className="btn-primary !bg-amber-600 hover:!bg-amber-700" onClick={() => (a.setError(null), setOpen("close"))}>
            🔒 បិទបញ្ជីដល់ {fmtDate(to)}
          </button>
        )}
        {lock && (
          <button className="btn-ghost" onClick={() => (a.setError(null), setOpen("reopen"))}>
            🔓 បើកបញ្ជីវិញ
          </button>
        )}
      </div>
      <ConfirmModal
        open={!!open}
        pending={a.pending}
        title={open === "close" ? "បិទបញ្ជី" : "បើកបញ្ជីវិញ"}
        text={(open === "close" ? `បិទបញ្ជីដល់ថ្ងៃ ${fmtDate(to)}? អ្នកប្រើផ្សេងក្រៅពី Admin នឹងមិនអាចបន្ថែម កែ ឬលុបប្រតិបត្តិការនៅថ្ងៃនេះ និងមុនថ្ងៃនេះបានទៀតទេ។` : "បើកបញ្ជីវិញ (ដកការចាក់សោ)? អ្នកប្រើនឹងអាចកែប្រតិបត្តិការចាស់ៗបានម្តងទៀត។") + (a.error ? "\n⚠ " + a.error : "")}
        confirmLabel={open === "close" ? "បិទបញ្ជី" : "បើកវិញ"}
        onClose={() => setOpen(null)}
        onConfirm={() =>
          a.submit(
            () => closeBooksAction(open === "close" ? to : ""),
            () => {
              setOpen(null);
              router.refresh();
            },
            open === "close" ? "បានបិទបញ្ជី" : "បានបើកបញ្ជីវិញ"
          )
        }
      />
    </>
  );
}
