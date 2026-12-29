import Link from "next/link";
import { notFound } from "next/navigation";
import { UNITS } from "@/lib/content";

export function generateStaticParams() {
  return UNITS.map((u) => ({ unit: String(u.unit) }));
}

export default async function UnitPage({ params }: { params: Promise<{ unit: string }> }) {
  const { unit } = await params;
  const u = UNITS.find((x) => x.unit === Number(unit));
  if (!u) notFound();
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <nav className="mb-4 text-sm">
        <Link href="/units" className="text-blue-600 hover:underline">الوحدات</Link>
        <span className="mx-2 text-slate-400">/</span>
        <span>الوحدة {u.unit}</span>
      </nav>
      <h1 className="text-2xl font-bold mb-2">الوحدة {u.unit}: {u.titleAr}</h1>
      <p className="text-slate-600 mb-6">{u.termLabel}</p>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-3">خدمات الوحدة</h2>
        <div className="rounded border bg-white p-4 text-sm text-slate-500">
          (خدمات الوحدة: امتحانات، ملخصات، معمل — قيد الإعداد)
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">الدروس</h2>
        <ul className="grid gap-3">
          {u.lessons.map((l) => (
            <li key={l.code} className="rounded border bg-white p-4 flex items-center justify-between">
              <Link href={`/lessons/${l.code}`} className="font-medium hover:underline">
                {l.code} — {l.titleAr}
              </Link>
              {l.parmagaUrl && (
                <a
                  href={l.parmagaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-600 hover:underline"
                >
                  شرح parmaga ↗
                </a>
              )}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}