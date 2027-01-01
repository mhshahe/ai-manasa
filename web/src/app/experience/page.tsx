import type { Metadata } from "next";
import Link from "next/link";
import { QUREO_COURSES } from "@/lib/experience";

export const metadata: Metadata = { title: "الخبرة العملية — Qureo" };

export default function ExperiencePage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <section className="relative overflow-hidden rounded-3xl hero-bg px-6 py-10 text-white sm:px-10">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative">
          <span className="text-xs font-extrabold text-gold-2">الخبرة العملية</span>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Qureo — الخبرة العملية في البرمجة</h1>
          <p className="mt-3 max-w-2xl text-sm leading-8 text-slate-200">
            كورسان تفاعليان كاملان في JavaScript وPython: شرح مكتوب، أمثلة كود تعمل أمامك،
            أخطاء شائعة محلولة، وتمارين ومشاريع تصحّح نفسها. يعملان على الهاتف والكمبيوتر.
          </p>
        </div>
      </section>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {QUREO_COURSES.map((course) => (
          <article key={course.id} className="card flex min-w-0 flex-col p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-navy">
                <span aria-hidden="true">{course.emoji}</span>
                {course.title}
              </h2>
              <span className="rounded-full bg-cream px-3 py-1 text-xs font-bold text-navy">
                {course.titleEn}
              </span>
            </div>

            <p className="mt-3 text-sm leading-7 text-muted">{course.summary}</p>

            <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold text-navy">
              <span className="rounded-full bg-cream px-3 py-1">{course.lessons} فصلًا</span>
              <span className="rounded-full bg-cream px-3 py-1">{course.exercises} تمرينًا ومشروعًا</span>
            </div>

            <ul className="mt-4 grid gap-1.5 text-sm leading-6 text-muted">
              {course.features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <span className="mt-1 text-gold" aria-hidden="true">✦</span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5">
              <a href={course.href} className="btn-navy w-full text-sm sm:w-auto">
                ابدأ {course.title}
              </a>
            </div>
          </article>
        ))}
      </div>

      <p className="mt-6 rounded-2xl border border-line bg-white/70 p-4 text-center text-xs leading-6 text-muted">
        محتوى Qureo محمي: النسخ والطباعة والتصوير متاحة للمدير فقط، ومغلقة على الطلاب.
        يتقدّم كل كورس على حدة ويُحفظ تقدمك في متصفحك تلقائيًا.
      </p>

      <p className="mt-8 text-center text-xs text-muted">
        <Link href="/units" className="font-bold text-navy-3 hover:underline">
          العودة إلى الوحدات الدراسية
        </Link>
      </p>
    </main>
  );
}
