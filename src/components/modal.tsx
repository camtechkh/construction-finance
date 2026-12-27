"use client";
import { useEffect } from "react";

export function Modal({
  open,
  title,
  onClose,
  children,
  wide,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", h);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="no-print fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-3 sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" className={`my-4 w-full ${wide ? "max-w-3xl" : "max-w-xl"} rounded-2xl bg-white shadow-2xl`}>
        <div className="flex items-center justify-between rounded-t-2xl border-b border-slate-200 bg-brand-950 px-5 py-3 text-white">
          <h2 className="text-base font-bold">{title}</h2>
          <button onClick={onClose} aria-label="បិទ" className="rounded-md px-2 py-1 text-xl leading-none text-white/80 hover:bg-white/10 hover:text-white">
            ×
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children, hint, className = "" }: { label: string; children: React.ReactNode; hint?: string; className?: string }) {
  return (
    <div className={className}>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function FormError({ text }: { text: string | null }) {
  if (!text) return null;
  return <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">⚠ {text}</div>;
}

export function ConfirmModal({
  open,
  title = "បញ្ជាក់",
  text,
  confirmLabel = "យល់ព្រម",
  danger,
  pending,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title?: string;
  text: string;
  confirmLabel?: string;
  danger?: boolean;
  pending?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <p className="mb-5 text-sm leading-relaxed text-slate-700">{text}</p>
      <div className="flex justify-end gap-2">
        <button className="btn-ghost" onClick={onClose} disabled={pending}>
          បោះបង់
        </button>
        <button className={danger ? "btn-danger" : "btn-primary"} onClick={onConfirm} disabled={pending}>
          {pending ? "កំពុងដំណើរការ..." : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
