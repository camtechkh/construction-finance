import { requirePage } from "@/lib/auth";
import { PERMISSIONS, ROLES, roleCan, type Permission, type Role } from "@/lib/permissions";

export const metadata = { title: "តួនាទី និងសិទ្ធិ" };

export default async function Page() {
  await requirePage("user.manage");
  const roles = Object.keys(ROLES) as Role[];
  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {roles.map((r) => (
          <div key={r} className="card p-4">
            <div className="font-bold text-brand-950">{ROLES[r].label}</div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">{ROLES[r].description}</p>
            <div className="mt-2 text-xs font-semibold text-slate-500">{ROLES[r].allProjects ? "ឃើញគ្រប់គម្រោង" : "ឃើញតែគម្រោងដែលបានចាត់តាំង"}</div>
          </div>
        ))}
      </div>
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr>
                <th className="th">សិទ្ធិ</th>
                {roles.map((r) => (
                  <th key={r} className="th text-center">
                    {ROLES[r].label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(Object.keys(PERMISSIONS) as Permission[]).map((p) => (
                <tr key={p}>
                  <td className="td">{PERMISSIONS[p]}</td>
                  {roles.map((r) => (
                    <td key={r} className="td text-center">
                      {roleCan(r, p) ? <span className="font-bold text-emerald-600">✓</span> : <span className="text-slate-300">—</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs text-slate-500">សម្គាល់៖ អ្នកគ្រប់គ្រងគម្រោង (Manager) អាចកែតែប្រតិបត្តិការដែលខ្លួនបានកត់ប៉ុណ្ណោះ។ ការចាក់សោរយៈពេលគណនេយ្យ ចាប់បានគ្រប់តួនាទី លើកលែង Admin។</p>
    </div>
  );
}
