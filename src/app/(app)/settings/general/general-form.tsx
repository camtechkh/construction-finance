"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { removeLogoAction, saveSettingsAction, uploadLogoAction } from "@/actions/masters";
import { Field, FormError } from "@/components/modal";
import { useSave } from "@/components/use-save";

function resizeToDataUrl(file: File, max = 320): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * k));
      const h = Math.max(1, Math.round(img.height * k));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      c.getContext("2d")!.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/png"));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("bad image"));
    };
    img.src = url;
  });
}

function LogoUploader({ logoV }: { logoV: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const up = useSave();
  const [localErr, setLocalErr] = useState<string | null>(null);
  const onFile = async (file?: File) => {
    if (!file) return;
    setLocalErr(null);
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return setLocalErr("សូមជ្រើសរើសរូប PNG, JPG ឬ WEBP");
    if (file.size > 8 * 1024 * 1024) return setLocalErr("រូបធំពេក (អតិបរមា 8MB)");
    try {
      const data = await resizeToDataUrl(file);
      up.submit(() => uploadLogoAction(data), () => router.refresh(), "បានអាប់ឡូត Logo");
    } catch {
      setLocalErr("មិនអាចអានរូបនេះបានទេ");
    }
    if (ref.current) ref.current.value = "";
  };
  return (
    <div className="sm:col-span-2">
      <div className="label">Logo ក្រុមហ៊ុន</div>
      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-dashed border-slate-300 p-4">
        <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
          {logoV ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/logo?v=${logoV}`} alt="Logo" className="h-full w-full object-contain" />
          ) : (
            <span className="text-3xl">🏗️</span>
          )}
        </div>
        <div className="space-y-2">
          <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" disabled={up.pending} onClick={() => ref.current?.click()}>
              ⬆ {logoV ? "ប្តូរ Logo" : "អាប់ឡូត Logo"}
            </button>
            {logoV && (
              <button type="button" className="btn-ghost !text-rose-600" disabled={up.pending} onClick={() => up.submit(() => removeLogoAction(), () => router.refresh(), "បានលុប Logo")}>
                លុប Logo
              </button>
            )}
          </div>
          <p className="text-xs text-slate-500">PNG / JPG / WEBP — ប្រព័ន្ធបង្រួមរូបឲ្យស្វ័យប្រវត្តិ</p>
          <FormError text={localErr || up.error} />
        </div>
      </div>
    </div>
  );
}

export function GeneralForm({ initial, logoV }: { initial: Record<string, string>; logoV: string }) {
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
        <LogoUploader logoV={logoV} />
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
