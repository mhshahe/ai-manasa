import Link from "next/link";
import { notFound } from "next/navigation";
import { UNITS } from "@/lib/content";

export function generateStaticParams() {
  return UNITS.flatMap((u) => u.lessons.map((l) => ({ code: l.code })));
}


export default async function LessonPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const decoded = decodeURIComponent(code);
  let found: { unit: number; lesson: (typeof UNITS)[0]["lessons"][0] } | null = null;
  for (const u of UNITS) {
    const l = u.lessons.find((x) => x.code === decoded);
    if (l) { found = { unit: u.unit, lesson: l }; break; }
  }
  if (!found) notFound();
  const { unit, lesson: l } = found;
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <nav className="mb-4 text-sm">
        <Link href="/units" className="text-blue-600 hover:underline">الوحدات</Link>
        <span className="mx-2 text-slate-400">/</span>
        <Link href={`/units/${unit}`} className="text-blue-600 hover:underline">الوحدة {unit}</Link>
        <span className="mx-2 text-slate-400">/</span>
        <span>{l.code}</span>
      </nav>
      <h1 className="text-2xl font-bold mb-2">{l.code} — {l.titleAr}</h1>

      <section className="mb-6">
        <h2 className="text-lg font-semibold mb-3">شرح parmaga (مرئي + صوت)</h2>
        {l.parmagaUrl ? (
          <div className="rounded border bg-white p-2">
            <iframe
              src={l.parmagaUrl}
              title={l.titleAr}
              className="w-full"
              style={{ height: "70vh", border: 0 }}
              loading="lazy"
              referrerPolicy="no-referrer"
            />
            <p className="text-xs text-slate-500 mt-2">
              إذا لم يظهر المحتوى،{" "}
              <a href={l.parmagaUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                افتح الدرس في parmaga.com
              </a>
              .
            </p>
          </div>
        ) : (
          <div className="rounded border bg-white p-4 text-sm text-slate-500">
            لا يوجد شرح parmaga لهذا الدرس (الترم الثاني قيد الإعداد).
            {l.siteUrl && (
              <a href={l.siteUrl} target="_blank" rel="noopener noreferrer" className="block mt-2 text-blue-600 hover:underline">
                مرجع الدرس ↗
              </a>
            )}
          </div>
        )}
      </section>

      <section className="mb-6">
        <h2 className="text-lg font-semibold mb-3">خدمات الدرس</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          <li className="rounded border bg-white p-3 text-sm">📝 ملاحظات (قيد الإعداد)</li>
          <li className="rounded border bg-white p-3 text-sm">🎯 تقييم (قيد الإعداد)</li>
          <li className="rounded border bg-white p-3 text-sm">🧪 معمل (قيد الإعداد)</li>
          <li className="rounded border bg-white p-3 text-sm">📊 تقدم (قيد الإعداد)</li>
        </ul>
      </section>
    </main>
  );
}