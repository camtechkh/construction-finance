"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { loginAction } from "@/actions/auth";
import { FormError } from "@/components/modal";

export default function LoginForm() {
  const router = useRouter();
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    start(async () => {
      const r = await loginAction(u, p);
      if (!r.ok) return setErr(r.error);
      router.replace(r.data?.mustChange ? "/profile?force=1" : "/dashboard");
      router.refresh();
    });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="label" htmlFor="u">
          ឈ្មោះអ្នកប្រើ
        </label>
        <input id="u" className="input" autoComplete="username" autoFocus value={u} onChange={(e) => setU(e.target.value)} placeholder="admin" />
      </div>
      <div>
        <label className="label" htmlFor="p">
          ពាក្យសម្ងាត់
        </label>
        <div className="relative">
          <input id="p" className="input pr-16" type={show ? "text" : "password"} autoComplete="current-password" value={p} onChange={(e) => setP(e.target.value)} />
          <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-2 px-2 text-xs font-semibold text-brand-600">
            {show ? "លាក់" : "បង្ហាញ"}
          </button>
        </div>
      </div>
      <FormError text={err} />
      <button className="btn-primary w-full !py-2.5" disabled={pending}>
        {pending ? "កំពុងចូល..." : "ចូលប្រើប្រាស់"}
      </button>
    </form>
  );
}
