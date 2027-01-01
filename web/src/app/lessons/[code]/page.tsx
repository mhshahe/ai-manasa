import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UNITS } from "@/lib/content";
import { getLessonContent } from "@/generated/lessons";
import { LessonContent } from "@/components/lesson-content";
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
  // نقرأ صفحات الكتاب فقط (نص الدرس نفسه يُجلب للواجهة من /api/lesson بعد فحص الصلاحية).
  const bookPages = getLessonContent(decoded)?.bookPages ?? "";
  const prev = pos > 0 ? FLAT[pos - 1] : null;
  const next = pos < FLAT.length - 1 ? FLAT[pos + 1] : null;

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
                {bookPages ? ` · كتاب الوزارة: صفحات ${bookPages}` : ""}
              </p>
            </div>
            <LessonDoneButton code={l.code} />
          </div>
        </div>
      </section>

      <div className="mt-6">
        <LessonContent code={decoded} title={l.titleAr} />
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
