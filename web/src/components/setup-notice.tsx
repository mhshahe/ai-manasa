import Link from "next/link";

export function SetupNotice() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <div className="card p-8 text-center">
        <h1 className="mb-2 text-2xl font-extrabold text-navy">تسجيل الدخول غير مفعَّل بعد</h1>
        <p className="mb-6 text-sm leading-7 text-muted">
          لم تُربط قاعدة البيانات بهذه النسخة بعد. راجع خطوات التفعيل في ملف
          <code className="mx-1 rounded bg-cream px-1.5 py-0.5">web/README.md</code>.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-navy px-5 py-2.5 text-sm font-bold text-white hover:bg-navy-2"
        >
          العودة إلى الرئيسية
        </Link>
      </div>
    </main>
  );
}
