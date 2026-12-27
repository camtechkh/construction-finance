import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/queries";
import LoginForm from "./login-form";

export const metadata = { title: "ចូលប្រើប្រាស់" };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.mustChangePassword ? "/profile?force=1" : "/dashboard");
  let company = "";
  try {
    company = (await getSettings()).company_name || "";
  } catch {}
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-brand-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-accent-500/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-brand-500/30 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-accent-500 text-2xl text-brand-950">🏗️</div>
          <div className="text-lg font-bold">{company || "គម្រោងសាងសង់"}</div>
        </div>
        <div className="relative">
          <h1 className="text-4xl font-bold leading-snug">
            ប្រព័ន្ធគ្រប់គ្រង
            <br />
            <span className="text-accent-500">ចំណូល ចំណាយ</span>
            <br />
            គម្រោងសាងសង់
          </h1>
          <ul className="mt-8 space-y-2 text-blue-100/90">
            <li>✓ តាមដានចំណូល ចំណាយ ថវិកា តាមគម្រោង</li>
            <li>✓ លុយដុល្លារ និងលុយរៀល ជាមួយអត្រាប្តូរប្រាក់</li>
            <li>✓ គណនីសាច់ប្រាក់ ធនាគារ និងការផ្ទេរលុយ</li>
            <li>✓ សិទ្ធិអ្នកប្រើប្រាស់ច្បាស់លាស់ ៤ កម្រិត</li>
            <li>✓ របាយការណ៍ Excel / បោះពុម្ព A4</li>
          </ul>
        </div>
        <div className="relative text-xs text-blue-200/70">Next.js · Neon Postgres · Vercel</div>
      </div>
      <div className="flex items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-sm">
          <div className="mb-6 text-center lg:hidden">
            <div className="mx-auto mb-2 grid h-14 w-14 place-items-center rounded-2xl bg-brand-950 text-3xl">🏗️</div>
            <div className="font-bold text-brand-950">{company || "គម្រោងសាងសង់"}</div>
          </div>
          <h2 className="text-2xl font-bold text-brand-950">ចូលប្រើប្រាស់</h2>
          <p className="mb-6 mt-1 text-sm text-slate-500">សូមបញ្ចូលឈ្មោះអ្នកប្រើ និងពាក្យសម្ងាត់របស់អ្នក</p>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
