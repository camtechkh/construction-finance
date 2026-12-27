import { companyHeader } from "@/lib/reports";
import { fmtDate, today } from "@/lib/format";

/** ក្បាលឯកសារ: អាជីវកម្ម + ចំណងជើង + កាលបរិច្ឆេទ (បង្ហាញពេលបោះពុម្ព/ទាញរូប) */
export async function PrintHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const h = await companyHeader();
  return (
    <div className="print-header border-b-2 border-slate-800 px-4 pb-3 pt-4 text-center">
      <div className="flex items-center justify-center gap-3">
        {h.logo && /* eslint-disable-next-line @next/next/no-img-element */ <img src={h.logo} alt="" className="h-14 w-14 object-contain" />}
        <div>
          <div className="text-xl font-bold text-slate-900">{h.name}</div>
          {(h.address || h.phone || h.email) && <div className="text-xs text-slate-600">{[h.address, h.phone, h.email].filter(Boolean).join(" · ")}</div>}
        </div>
      </div>
      <div className="mt-2 text-lg font-bold text-slate-900">{title}</div>
      {subtitle && <div className="text-sm text-slate-600">{subtitle}</div>}
      <div className="text-xs text-slate-500">កាលបរិច្ឆេទបោះពុម្ព៖ {fmtDate(today())}</div>
    </div>
  );
}
