"use client";
export function PrintButton({ label = "🖨 បោះពុម្ព" }: { label?: string }) {
  return (
    <button className="btn-ghost no-print" onClick={() => window.print()}>
      {label}
    </button>
  );
}
