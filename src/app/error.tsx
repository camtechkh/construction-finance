"use client";
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto mt-24 max-w-md rounded-2xl bg-white p-8 text-center shadow">
      <div className="text-5xl">⚠️</div>
      <h1 className="mt-3 text-xl font-bold text-brand-950">មានបញ្ហាកើតឡើង</h1>
      <p className="mt-2 text-sm text-slate-600">សូមព្យាយាមម្តងទៀត។ បើនៅតែមានបញ្ហា សូមទាក់ទងអ្នកគ្រប់គ្រង។</p>
      {error.digest && <p className="num mt-2 text-xs text-slate-400">កូដ: {error.digest}</p>}
      <button className="btn-primary mt-5" onClick={reset}>
        ព្យាយាមម្តងទៀត
      </button>
    </div>
  );
}
