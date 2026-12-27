import Link from "next/link";
export const metadata = { title: "គ្មានសិទ្ធិ" };
export default function Forbidden() {
  return (
    <div className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <div className="mb-3 text-6xl">🔒</div>
        <h1 className="text-2xl font-bold text-brand-950">អ្នកមិនមានសិទ្ធិចូលមើលទំព័រនេះទេ</h1>
        <p className="mt-2 text-slate-500">សូមទាក់ទងអ្នកគ្រប់គ្រងប្រព័ន្ធ ប្រសិនបើអ្នកគិតថានេះជាកំហុស។</p>
        <Link href="/dashboard" className="btn-primary mt-6">
          ត្រឡប់ទៅផ្ទាំងគ្រប់គ្រង
        </Link>
      </div>
    </div>
  );
}
