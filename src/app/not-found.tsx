import Link from "next/link";
export default function NotFound() {
  return (
    <div className="mx-auto mt-24 max-w-md rounded-2xl bg-white p-8 text-center shadow">
      <div className="text-5xl">🔎</div>
      <h1 className="mt-3 text-xl font-bold text-brand-950">រកមិនឃើញទំព័រ</h1>
      <p className="mt-2 text-sm text-slate-600">ទំព័រដែលអ្នកស្វែងរកមិនមាន ឬអ្នកគ្មានសិទ្ធិចូលមើល។</p>
      <Link href="/dashboard" className="btn-primary mt-5 inline-flex">
        ត្រឡប់ទៅផ្ទាំងគ្រប់គ្រង
      </Link>
    </div>
  );
}
