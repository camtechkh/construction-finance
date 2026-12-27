"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { logoutAction } from "@/actions/auth";

function FontSize() {
  const [lv, setLv] = useState(2);
  useEffect(() => {
    try {
      const v = Number(localStorage.getItem("cf_fs"));
      if (v >= 1 && v <= 4) setLv(v);
    } catch {}
  }, []);
  const set = (n: number) => {
    const v = Math.min(4, Math.max(1, n));
    setLv(v);
    document.documentElement.setAttribute("data-fs", String(v));
    try {
      localStorage.setItem("cf_fs", String(v));
    } catch {}
  };
  return (
    <div className="no-print flex items-center overflow-hidden rounded-lg border border-slate-300 bg-white" title="ទំហំអក្សរ">
      <button className="px-2.5 py-1.5 text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-30" onClick={() => set(lv - 1)} disabled={lv <= 1} aria-label="អក្សរតូចជាង">
        A−
      </button>
      <span className="border-x border-slate-200 px-2 text-xs font-semibold text-slate-500">{["", "តូច", "ធម្មតា", "ធំ", "ធំបំផុត"][lv]}</span>
      <button className="px-2.5 py-1.5 text-base font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-30" onClick={() => set(lv + 1)} disabled={lv >= 4} aria-label="អក្សរធំជាង">
        A+
      </button>
    </div>
  );
}

export type NavItem = { href: string; label: string; icon: string };

export function Shell({
  nav,
  user,
  company,
  rate,
  logo = "",
  locked = false,
  children,
}: {
  nav: NavItem[];
  user: { name: string; roleLabel: string; username: string };
  company: string;
  rate: number;
  logo?: string;
  locked?: boolean;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => path === href || path.startsWith(href + "/");

  const sidebar = (
    <div className="flex h-full flex-col bg-brand-950 text-white">
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-4">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" className="h-10 w-10 shrink-0 rounded-xl bg-white object-contain p-0.5" />
        ) : (
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-500 text-xl text-brand-950">🏗️</div>
        )}
        <div className="min-w-0">
          <div className="truncate text-sm font-bold">{company || "គម្រោងសាងសង់"}</div>
          <div className="text-xs text-blue-200/80">ចំណូល · ចំណាយ · ថវិកា</div>
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {locked && <div className="mb-2 rounded-lg bg-amber-400/15 px-3 py-2 text-xs leading-relaxed text-amber-200">🔐 សូមប្តូរពាក្យសម្ងាត់ជាមុនសិន ទើបអាចប្រើម៉ឺនុយបាន</div>}
        {nav.map((n) => locked ? (
          <span key={n.href} className="nav-link cursor-not-allowed opacity-40">
            <span className="w-5 text-center text-base">{n.icon}</span>
            {n.label}
            <span className="ml-auto text-xs">🔒</span>
          </span>
        ) : (
          <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className={`nav-link ${active(n.href) ? "nav-link-active" : ""}`}>
            <span className="w-5 text-center text-base">{n.icon}</span>
            {n.label}
          </Link>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3 text-xs text-blue-200/80">
        <div>
          អត្រា: <span className="num font-semibold text-white">$1 = ៛{rate.toLocaleString("en-US")}</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="no-print sticky top-0 hidden h-[100dvh] lg:block">{sidebar}</aside>
      {open && (
        <div className="no-print fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[260px] shadow-2xl">{sidebar}</div>
        </div>
      )}
      <div className="min-w-0">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-2.5 backdrop-blur">
          <button className="btn-ghost btn-sm lg:hidden" onClick={() => setOpen(true)} aria-label="ម៉ឺនុយ">
            ☰ ម៉ឺនុយ
          </button>
          <div className="hidden text-sm text-slate-500 lg:block">សូមស្វាគមន៍ត្រឡប់មកវិញ 👋</div>
          <div className="flex items-center gap-2 sm:gap-3">
            <FontSize />
            <Link href="/profile" className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-slate-100">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white">{user.name.trim().slice(0, 1).toUpperCase()}</span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-sm font-semibold text-slate-800">{user.name}</span>
                <span className="block text-xs text-slate-500">{user.roleLabel}</span>
              </span>
            </Link>
            <form action={logoutAction}>
              <button className="btn-ghost btn-sm" type="submit">
                ចាកចេញ
              </button>
            </form>
          </div>
        </header>
        <main className="p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
