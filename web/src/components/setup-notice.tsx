import Link from "next/link";

export function SetupNotice() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-2 text-2xl font-bold">تسجيل الدخول غير مفعَّل بعد</h1>
      <p className="mb-4 text-slate-600">
        لم تُربط قاعدة البيانات (Convex) بهذه النسخة بعد. راجع خطوات التفعيل في
        <code className="mx-1 rounded bg-slate-100 px-1">web/README.md</code>.
      </p>
      <Link href="/" className="text-blue-600 hover:underline">
        ← الرئيسية
      </Link>
    </main>
  );
}
