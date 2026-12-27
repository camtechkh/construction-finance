"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function SettingsTabs({ tabs }: { tabs: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <div className="no-print mb-5 flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} className={`tab ${path.startsWith(t.href) ? "tab-active" : ""}`}>
          {t.label}
        </Link>
      ))}
    </div>
  );
}
