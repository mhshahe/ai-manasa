import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UNITS } from "@/lib/content";
import { getLessonContent } from "@/generated/lessons";
import { LessonAccess } from "@/components/lesson-access";
import { LessonViewer } from "@/components/lesson-viewer";
import { LessonQuiz } from "@/components/lesson-quiz";
import { LessonDoneButton } from "@/components/lesson-done";

export function generateStaticParams() {
  return UNITS.flatMap((u) => u.lessons.map((l) => ({ code: l.code })));
}

const FLAT = UNITS.flatMap((u) => u.lessons.map((l) => ({ ...l, unit: u.unit })));

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const decoded = decodeURIComponent(code);
  const l = FLAT.find((x) => x.code === decoded);
  return { title: l ? `${l.code} — ${l.titleAr}` : "الدرس" };
}

export default async function LessonPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const decoded = decodeURIComponent(code);
  const pos = FLAT.findIndex((x) => x.code === decoded);
  if (pos === -1) notFound();
  const l = FLAT[pos];
  const unit = UNITS.find((u) => u.unit === l.unit)!;
  const c = getLessonContent(decoded);
  const prev = pos > 0 ? FLAT[pos - 1] : null;
  const next = pos < FLAT.length - 1 ? FLAT[pos + 1] : null;

  const qCount = c
    ? c.quiz.mcq.length + c.quiz.tf.length + c.quiz.fill.length + c.quiz.essay.length
    : 0;

  const explainNode = c ? (
    <div>
      <div className="card p-5 sm:p-8">
        <article className="lesson-prose" dangerouslySetInnerHTML={{ __html: c.explanationHtml }} />
      </div>
      {!c.interactive ? (
        <p className="mt-4 rounded-2xl border border-dashed border-line bg-white/60 p-4 text-center text-xs leading-6 text-muted">
          الشرح التفاعلي المسموع لهذا الدرس قيد الإعداد — يمكنك الآن مذاكرة الشرح الكامل
          وحل أسئلة الدرس.
        </p>
      ) : null}
    </div>
  ) : (
    <div className="card p-8 text-center text-sm text-muted">
      محتوى هذا الدرس قيد الإعداد.
    </div>
  );
  const interactiveNode = c?.interactive ? (
    <LessonViewer pages={c.interactive.pages} code={decoded} />
  ) : null;
  const quizNode = c && qCount > 0 ? <LessonQuiz quiz={c.quiz} code={decoded} /> : null;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
      <section className="relative overflow-hidden rounded-3xl hero-bg text-white">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative p-6 sm:p-8">
          <nav className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <Link href="/units" className="hover:text-white">
              الوحدات
            </Link>
            <span>/</span>
            <Link href={`/units/${unit.unit}`} className="hover:text-white">
              الوحدة {unit.unit}: {unit.titleAr}
            </Link>
            <span>/</span>
            <span className="text-gold-2">الدرس {l.code}</span>
          </nav>
          <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <span className="inline-flex items-center rounded-lg border border-gold/40 bg-gold/15 px-2.5 py-1 text-xs font-extrabold text-gold-2">
                الدرس {l.code}
              </span>
              <h1 className="mt-3 text-2xl font-extrabold leading-snug sm:text-3xl">
                {l.titleAr}
              </h1>
              <p className="mt-2 text-xs text-slate-300 sm:text-sm">
                {unit.termLabel}
                {c?.bookPages ? ` · كتاب الوزارة: صفحات ${c.bookPages}` : ""}
              </p>
            </div>
            <LessonDoneButton code={l.code} />
          </div>
        </div>
      </section>

      <div className="mt-6">
        <LessonAccess
          code={decoded}
          explain={explainNode}
          interactive={interactiveNode}
          pagesCount={c?.interactive?.pages.length ?? 0}
          quiz={quizNode}
          quizCount={qCount}
        />
      </div>

      {prev || next ? (
        <nav className="mt-10 grid gap-3 sm:grid-cols-2" aria-label="التنقل بين الدروس">
          {prev ? (
            <Link
              href={`/lessons/${prev.code}`}
              className="card flex items-center gap-3 p-4 transition hover:border-gold"
            >
              <span className="text-lg text-gold">→</span>
              <span className="min-w-0">
                <span className="block text-[11px] font-semibold text-muted">الدرس السابق</span>
                <span className="block truncate text-sm font-bold text-navy">
                  {prev.code} — {prev.titleAr}
                </span>
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link
              href={`/lessons/${next.code}`}
              className="card flex items-center justify-end gap-3 p-4 text-end transition hover:border-gold"
            >
              <span className="min-w-0">
                <span className="block text-[11px] font-semibold text-muted">الدرس التالي</span>
                <span className="block truncate text-sm font-bold text-navy">
                  {next.code} — {next.titleAr}
                </span>
              </span>
              <span className="text-lg text-gold">←</span>
            </Link>
          ) : null}
        </nav>
      ) : null}
    </main>
  );
}
