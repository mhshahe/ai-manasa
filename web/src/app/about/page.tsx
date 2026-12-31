import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { UNITS, TOTAL_LESSONS } from "@/lib/content";
import { LESSON_CONTENT } from "@/generated/lessons";
import glossary from "@/generated/glossary.json";

export const metadata: Metadata = { title: "عن المنصة" };

export default function AboutPage() {
  const t = SITE.teacher;
  const contents = Object.values(LESSON_CONTENT);
  const pagesCount = contents.reduce((a, c) => a + (c.interactive?.pages.length ?? 0), 0);
  const n = (x: number) => x.toLocaleString("en-US");

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <section className="relative mb-8 overflow-hidden rounded-3xl hero-bg px-6 py-10 text-white sm:px-10">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative grid items-center gap-6 sm:grid-cols-[auto_1fr]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={SITE.photoAlt}
            alt={t.name}
            width={200}
            height={248}
            className="h-44 w-36 rounded-2xl object-cover object-top ring-4 ring-gold/50"
          />
          <div>
            <span className="text-xs font-extrabold text-gold-2">عن المنصة</span>
            <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{SITE.name}</h1>
            <p className="mt-2 text-sm font-bold text-gold-2">
              {t.name} — {t.role}
            </p>
            <p className="mt-3 max-w-2xl text-sm leading-8 text-slate-200">
              {t.bio} {t.org}.
            </p>
          </div>
        </div>
      </section>

      <section className="mb-8 grid gap-4 md:grid-cols-2">
        <article className="card p-5">
          <h2 className="text-lg font-extrabold text-navy">ماذا تقدّم المنصة؟</h2>
          <p className="mt-2 text-sm leading-8 text-muted">
            منهج {SITE.subject} للصف الثاني الثانوي (البكالوريا المصرية) كاملًا: {UNITS.length}{" "}
            وحدات و{TOTAL_LESSONS} درسًا، كل درس فيه شرح مكتوب، وشرح تفاعلي مسموع
            ({n(pagesCount)} صفحة مصوّرة بتسجيلات صوتية عربية وإنجليزية)، وأسئلة «اختبر نفسك»
            بتصحيح فوري، واختبار شامل بمؤقّت، وقاموس مصطلحات ({glossary.total} مصطلحًا). المحتوى
            كله داخل المنصة بلا روابط لمصادر خارجية.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/units" className="btn-navy text-sm">
              الوحدات الدراسية
            </Link>
            <Link href="/pricing" className="btn-gold text-sm">
              الاشتراكات
            </Link>
          </div>
        </article>

        <article className="card p-5">
          <h2 className="text-lg font-extrabold text-navy">تواصل مع المهندس</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {t.phones.map((p) => (
              <li key={p}>
                <a href={`tel:${p}`} dir="ltr" className="font-bold text-navy-3 hover:underline">
                  {p}
                </a>
              </li>
            ))}
            <li>
              <a href={`mailto:${t.email}`} dir="ltr" className="font-bold text-navy-3 hover:underline">
                {t.email}
              </a>
            </li>
          </ul>
          <h3 className="mt-5 text-sm font-extrabold text-navy">المواقع الرسمية</h3>
          <ul className="mt-2 space-y-1.5 text-xs leading-6">
            {SITE.ministryLinks.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-navy-3 underline decoration-gold/60 underline-offset-4 hover:text-navy"
                >
                  {l.label} ↗
                </a>
              </li>
            ))}
          </ul>
        </article>
      </section>

      <section className="card p-5">
        <h2 className="text-lg font-extrabold text-navy">أسئلة متكررة وروابط سريعة</h2>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <Link href="/faq" className="rounded-xl border border-line bg-white px-4 py-2 font-bold text-navy hover:bg-cream">
            الأسئلة الشائعة
          </Link>
          <Link href="/exams" className="rounded-xl border border-line bg-white px-4 py-2 font-bold text-navy hover:bg-cream">
            الاختبار الشامل
          </Link>
          <Link href="/glossary" className="rounded-xl border border-line bg-white px-4 py-2 font-bold text-navy hover:bg-cream">
            قاموس المصطلحات
          </Link>
          <Link href="/search" className="rounded-xl border border-line bg-white px-4 py-2 font-bold text-navy hover:bg-cream">
            البحث في المنصة
          </Link>
        </div>
      </section>
    </main>
  );
}
