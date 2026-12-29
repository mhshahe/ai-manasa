import Link from "next/link";
import { UNITS } from "@/lib/content";

export default function Home() {
  const totalLessons = UNITS.reduce((a, u) => a + u.lessons.length, 0);
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold">منصة البرمجة والذكاء الاصطناعي</h1>
        <p className="mt-2 text-slate-600">الصف الثاني الثانوي (البكالوريا المصرية)</p>
      </header>

      <section className="grid gap-4 sm:grid-cols-3 mb-10">
        <div className="rounded-lg border bg-white p-4">
          <div className="text-2xl font-bold">{UNITS.length}</div>
          <div className="text-sm text-slate-500">وحدات</div>
        </div>
        <div className="rounded-lg border bg-white p-4">
          <div className="text-2xl font-bold">{totalLessons}</div>
          <div className="text-sm text-slate-500">دروس</div>
        </div>
        <div className="rounded-lg border bg-white p-4">
          <div className="text-2xl font-bold">2</div>
          <div className="text-sm text-slate-500">أترام</div>
        </div>
      </section>

      <nav className="flex flex-wrap gap-3 mb-10">
        <Link href="/units" className="rounded bg-blue-600 px-4 py-2 text-white">الوحدات</Link>
        <Link href="/register" className="rounded border px-4 py-2">إنشاء حساب</Link>
        <Link href="/login" className="rounded border px-4 py-2">تسجيل الدخول</Link>
      </nav>

      <section>
        <h2 className="text-xl font-semibold mb-3">الوحدات</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {UNITS.map((u) => (
            <li key={u.unit} className="rounded border bg-white p-4">
              <Link href={`/units/${u.unit}`} className="font-medium hover:underline">
                الوحدة {u.unit}: {u.titleAr}
              </Link>
              <div className="text-xs text-slate-500 mt-1">
                {u.termLabel} · {u.lessons.length} دروس
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}