import type { Metadata } from "next";
import Link from "next/link";
import { UNITS, TOTAL_LESSONS } from "@/lib/content";

export const metadata: Metadata = { title: "الوحدات الدراسية" };

export default function UnitsPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <section className="relative mb-10 overflow-hidden rounded-3xl hero-bg px-6 py-10 text-white sm:px-10">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative">
          <span className="text-xs font-extrabold text-gold-2">الخطة الدراسية</span>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">الوحدات الدراسية</h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-200">
            {UNITS.length} وحدات و{TOTAL_LESSONS} درسًا موزعة على الترمين. لكل درس شرح كامل،
            وشرح تفاعلي مسموع، وتدريبات — اختر وحدة وابدأ.
          </p>
          <div className="mt-5 flex flex-wrap gap-2 text-xs">
            <a href="#term-1" className="rounded-xl border border-white/25 px-3.5 py-2 font-bold hover:bg-white/10">
              الترم الأول (4 وحدات)
            </a>
            <a href="#term-2" className="rounded-xl border border-white/25 px-3.5 py-2 font-bold hover:bg-white/10">
              الترم الثاني (3 وحدات)
            </a>
            <Link href="/glossary" className="rounded-xl border border-white/25 px-3.5 py-2 font-bold hover:bg-white/10">
              قاموس المصطلحات
            </Link>
          </div>
        </div>
      </section>

      {[1, 2].map((term) => (
        <section key={term} id={`term-${term}`} className="mb-12 scroll-mt-24 last:mb-0">
          <div className="mb-4 flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-gold" />
            <h2 className="text-lg font-extrabold text-navy">
              {term === 1 ? "الترم الأول" : "الترم الثاني"}
            </h2>
            <span className="text-xs text-muted">
              {term === 1 ? "الجزء الأول" : "الجزء الثاني"}
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {UNITS.filter((u) => u.term === term).map((u) => (
              <Link
                key={u.unit}
                href={`/units/${u.unit}`}
                className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-gold"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-navy text-xl font-extrabold text-gold-2">
                    {u.unit}
                  </span>
                  <span className="rounded-full bg-cream px-2.5 py-1 text-[11px] font-bold text-muted">
                    {u.lessons.length} دروس
                  </span>
                </div>
                <h3 className="mt-3 text-lg font-extrabold leading-snug text-navy transition-colors group-hover:text-navy-3">
                  {u.titleAr}
                </h3>
                <p className="mt-1.5 flex-1 text-sm leading-7 text-muted">{u.description}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {u.lessons.map((l) => (
                    <span key={l.code} className="rounded-lg bg-cream px-2 py-1 text-[11px] font-bold text-navy">
                      {l.code}
                    </span>
                  ))}
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-gold">
                  استعرض الوحدة ←
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
