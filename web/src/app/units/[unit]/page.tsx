import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UNITS } from "@/lib/content";
import { getLessonContent } from "@/generated/lessons";

export function generateStaticParams() {
  return UNITS.map((u) => ({ unit: String(u.unit) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ unit: string }>;
}): Promise<Metadata> {
  const { unit } = await params;
  const u = UNITS.find((x) => x.unit === Number(unit));
  return { title: u ? `الوحدة ${u.unit}: ${u.titleAr}` : "الوحدة" };
}

export default async function UnitPage({ params }: { params: Promise<{ unit: string }> }) {
  const { unit } = await params;
  const u = UNITS.find((x) => x.unit === Number(unit));
  if (!u) notFound();

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <nav className="mb-4 text-xs text-muted">
        <Link href="/units" className="font-semibold text-navy hover:underline">
          الوحدات
        </Link>
        <span className="mx-2">/</span>
        <span>الوحدة {u.unit}</span>
      </nav>

      <section className="relative mb-8 overflow-hidden rounded-3xl hero-bg px-6 py-8 text-white sm:px-9">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative flex flex-wrap items-start gap-5">
          <span className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-gold/50 bg-gold/15 text-3xl font-extrabold text-gold-2">
            {u.unit}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-gold-2">{u.termLabel}</div>
            <h1 className="mt-1 text-2xl font-extrabold leading-snug sm:text-3xl">
              الوحدة {u.unit}: {u.titleAr}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-200">{u.description}</p>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full bg-gold" />
          <h2 className="text-lg font-extrabold text-navy">دروس الوحدة ({u.lessons.length})</h2>
        </div>
        <ul className="grid gap-3">
          {u.lessons.map((l) => {
            const c = getLessonContent(l.code);
            const qCount = c
              ? c.quiz.mcq.length + c.quiz.tf.length + c.quiz.fill.length + c.quiz.essay.length
              : 0;
            return (
              <li
                key={l.code}
                className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cream text-sm font-extrabold text-navy">
                    {l.code}
                  </span>
                  <div className="min-w-0">
                    <Link
                      href={`/lessons/${l.code}`}
                      className="text-base font-extrabold text-navy hover:text-navy-3"
                    >
                      {l.titleAr}
                    </Link>
                    <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
                      {c ? (
                        <span className="rounded-full bg-cream px-2 py-0.5 font-semibold text-muted">
                          شرح كامل
                        </span>
                      ) : null}
                      {c?.interactive ? (
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">
                          شرح تفاعلي مسموع · {c.interactive.pages.length} صفحة
                        </span>
                      ) : (
                        <span className="rounded-full bg-cream px-2 py-0.5 font-semibold text-muted">
                          الشرح التفاعلي قريبًا
                        </span>
                      )}
                      {qCount > 0 ? (
                        <span className="rounded-full bg-cream px-2 py-0.5 font-semibold text-muted">
                          {qCount} سؤالًا
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
                <Link
                  href={`/lessons/${l.code}`}
                  className="inline-flex shrink-0 items-center justify-center gap-1 rounded-xl bg-navy px-4 py-2 text-sm font-bold text-white transition hover:bg-navy-2"
                >
                  ابدأ الدرس
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
