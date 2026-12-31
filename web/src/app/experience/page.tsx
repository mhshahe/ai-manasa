import type { Metadata } from "next";
import Link from "next/link";
import { EXPERIENCE_TRACKS } from "@/lib/experience";

export const metadata: Metadata = { title: "الخبرة العملية" };

export default function ExperiencePage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <section className="relative overflow-hidden rounded-3xl hero-bg px-6 py-10 text-white sm:px-10">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative">
          <span className="text-xs font-extrabold text-gold-2">الخبرة العملية</span>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
            الخبرة العملية في البرمجة
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-8 text-slate-200">
            مسارات عملية في البرمجة: JavaScript بالمستويات الثلاثة، وPython. كل مسار يشرح
            الخبرة العملية خطوة بخطوة مع أمثلة كود.
          </p>
        </div>
      </section>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {EXPERIENCE_TRACKS.map((track) => (
          <article key={track.id} className="card flex min-w-0 flex-col p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-navy">{track.title}</h2>
              {track.level ? (
                <span className="rounded-full bg-cream px-3 py-1 text-xs font-bold text-navy">
                  {track.level}
                </span>
              ) : null}
            </div>

            {track.summary ? (
              <p className="mt-2 text-sm leading-7 text-muted">{track.summary}</p>
            ) : null}

            {track.sections.length > 0 ? (
              <div className="mt-4 space-y-4">
                {track.sections.map((sec, i) => (
                  <section key={i}>
                    <h3 className="text-sm font-extrabold text-navy">{sec.title}</h3>
                    {sec.paragraphs.map((p, j) => (
                      <p key={j} className="mt-1.5 text-sm leading-7 text-muted">
                        {p}
                      </p>
                    ))}
                    {sec.code ? (
                      <pre
                        dir="ltr"
                        className="mt-2 overflow-x-auto rounded-xl bg-navy p-3 text-xs leading-6 text-slate-100"
                      >
                        <code>{sec.code}</code>
                      </pre>
                    ) : null}
                  </section>
                ))}
              </div>
            ) : (
              <p className="mt-4 rounded-2xl border border-dashed border-line bg-white/60 p-4 text-center text-xs leading-6 text-muted">
                المحتوى قيد الإعداد — سيُضاف قريبًا.
              </p>
            )}
          </article>
        ))}
      </div>

      <p className="mt-8 text-center text-xs text-muted">
        <Link href="/units" className="font-bold text-navy-3 hover:underline">
          العودة إلى الوحدات الدراسية
        </Link>
      </p>
    </main>
  );
}
