"use client";
import { useState } from "react";
import { deleteUserAction, saveUserAction, signOutUserAction } from "@/actions/users";
import { ConfirmModal, Field, FormError, Modal } from "@/components/modal";
import { useSave } from "@/components/use-save";
import { fmtDateTime } from "@/lib/format";
import { ROLES, type Role } from "@/lib/permissions";

type U = { id: number; username: string; name: string; email: string | null; phone: string | null; role: Role; active: boolean; last_login_at: string | null; must_change_password: boolean; project_ids: number[] };

export function UsersView({ users, projects, meId }: { users: U[]; projects: { id: number; name: string }[]; meId: number }) {
  const [edit, setEdit] = useState<Partial<U> | null>(null);
  const [del, setDel] = useState<U | null>(null);
  const [f, setF] = useState<any>({});
  const save = useSave();
  const rm = useSave();
  const act = useSave();
  const open = (u: Partial<U>) => {
    save.setError(null);
    setF({ username: u.username || "", name: u.name || "", email: u.email || "", phone: u.phone || "", role: u.role || "manager", active: u.active ?? true, password: "", projectIds: u.project_ids || [] });
    setEdit(u);
  };
  const toggleP = (id: number) => setF((s: any) => ({ ...s, projectIds: s.projectIds.includes(id) ? s.projectIds.filter((x: number) => x !== id) : [...s.projectIds, id] }));
  const scoped = !!edit && !ROLES[f.role as Role]?.allProjects;

  return (
    <>
      <div className="mb-3">
        <button className="btn-primary" onClick={() => open({})}>
          ＋ អ្នកប្រើថ្មី
        </button>
      </div>
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px]">
            <thead>
              <tr>
                <th className="th">ឈ្មោះ</th>
                <th className="th">ឈ្មោះគណនី</th>
                <th className="th">តួនាទី</th>
                <th className="th">គម្រោងដែលអាចចូល</th>
                <th className="th">ចូលចុងក្រោយ</th>
                <th className="th" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className={u.active ? "" : "opacity-50"}>
                  <td className="td font-semibold">
                    {u.name}
                    {u.id === meId && <span className="badge ml-2 bg-brand-50 text-brand-700">ខ្ញុំ</span>}
                    {!u.active && <span className="ml-2 text-xs font-normal text-slate-400">(បិទ)</span>}
                    {u.must_change_password && <span className="badge ml-2 bg-amber-100 text-amber-800">ត្រូវប្តូរពាក្យសម្ងាត់</span>}
                  </td>
                  <td className="td num">{u.username}</td>
                  <td className="td">{ROLES[u.role]?.label}</td>
                  <td className="td text-xs text-slate-600">{ROLES[u.role]?.allProjects ? "គ្រប់គម្រោង" : u.project_ids.length ? projects.filter((p) => u.project_ids.includes(p.id)).map((p) => p.name).join(", ") : <span className="text-rose-600">មិនទាន់កំណត់</span>}</td>
                  <td className="td text-xs text-slate-500">{u.last_login_at ? fmtDateTime(u.last_login_at) : "មិនទាន់ចូល"}</td>
                  <td className="td whitespace-nowrap text-right">
                    <button className="btn-ghost btn-sm" onClick={() => open(u)}>
                      កែ
                    </button>{" "}
                    <button className="btn-ghost btn-sm" disabled={act.pending} onClick={() => act.submit(() => signOutUserAction(u.id), undefined, "បានចេញពីគ្រប់ឧបករណ៍")}>
                      បង្ខំចេញ
                    </button>{" "}
                    {u.id !== meId && (
                      <button className="btn-ghost btn-sm !text-rose-600" onClick={() => setDel(u)}>
                        លុប
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {act.error && <div className="mt-2"><FormError text={act.error} /></div>}

      <Modal open={!!edit} onClose={() => setEdit(null)} wide title={edit?.id ? "កែអ្នកប្រើប្រាស់" : "បង្កើតអ្នកប្រើប្រាស់ថ្មី"}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.submit(() => saveUserAction({ id: edit?.id, ...f, password: f.password || null }), () => setEdit(null));
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="ឈ្មោះពេញ *">
              <input className="input" required value={f.name ?? ""} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus />
            </Field>
            <Field label="ឈ្មោះគណនី (login) *" hint="a-z, 0-9, . _ -">
              <input className="input num" required value={f.username ?? ""} onChange={(e) => setF({ ...f, username: e.target.value })} autoComplete="off" />
            </Field>
            <Field label="អ៊ីមែល">
              <input className="input" value={f.email ?? ""} onChange={(e) => setF({ ...f, email: e.target.value })} />
            </Field>
            <Field label="ទូរស័ព្ទ">
              <input className="input" value={f.phone ?? ""} onChange={(e) => setF({ ...f, phone: e.target.value })} />
            </Field>
            <Field label={edit?.id ? "ពាក្យសម្ងាត់ថ្មី (ទុកទទេ = មិនប្តូរ)" : "ពាក្យសម្ងាត់ *"} hint="យ៉ាងតិច ៨ តួអក្សរ — អ្នកប្រើនឹងត្រូវប្តូរពេលចូលលើកដំបូង">
              <input type="text" className="input num" autoComplete="new-password" value={f.password ?? ""} onChange={(e) => setF({ ...f, password: e.target.value })} required={!edit?.id} />
            </Field>
            <Field label="តួនាទី *">
              <select className="input" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
                {(Object.keys(ROLES) as Role[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLES[r].label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">{ROLES[f.role as Role]?.description}</p>
          {scoped && (
            <div>
              <div className="label">គម្រោងដែលអាចចូលមើល/កត់ត្រា *</div>
              <div className="grid gap-1.5 rounded-lg border border-slate-200 p-3 sm:grid-cols-2">
                {projects.map((p) => (
                  <label key={p.id} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={(f.projectIds ?? []).includes(p.id)} onChange={() => toggleP(p.id)} /> {p.name}
                  </label>
                ))}
                {!projects.length && <span className="text-sm text-slate-400">មិនទាន់មានគម្រោង</span>}
              </div>
            </div>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={!!f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> គណនីដំណើរការ (បើបិទ មិនអាចចូលប្រព័ន្ធបាន)
          </label>
          <FormError text={save.error} />
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button type="button" className="btn-ghost" onClick={() => setEdit(null)}>
              បោះបង់
            </button>
            <button className="btn-primary" disabled={save.pending}>
              {save.pending ? "កំពុងរក្សាទុក..." : "រក្សាទុក"}
            </button>
          </div>
        </form>
      </Modal>
      <ConfirmModal
        open={!!del}
        danger
        pending={rm.pending}
        title="លុបអ្នកប្រើប្រាស់"
        text={del ? `លុប «${del.name}» (${del.username})? ប្រតិបត្តិការដែលគាត់បានកត់ នៅតែរក្សាទុក។ ប្រសិនបើគ្រាន់តែចង់បិទការចូល សូមកែ ហើយបិទ «គណនីដំណើរការ»។${rm.error ? "\n⚠ " + rm.error : ""}` : ""}
        confirmLabel="លុប"
        onClose={() => setDel(null)}
        onConfirm={() => rm.submit(() => deleteUserAction(del!.id), () => setDel(null), "បានលុបអ្នកប្រើប្រាស់")}
      />
    </>
  );
}
