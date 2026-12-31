import Link from "next/link";
import { UNITS, TOTAL_LESSONS } from "@/lib/content";
import { SITE } from "@/lib/site";
import { LESSON_CONTENT } from "@/generated/lessons";
import glossary from "@/generated/glossary.json";

const ICONS: Record<string, string> = {
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
  audio: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
  quiz: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.8h6V4"/><path d="M9.6 11a2.4 2.4 0 1 1 3.6 2.1c-.8.5-1.2 1-1.2 1.8"/><circle cx="12" cy="17.4" r=".7" fill="currentColor" stroke="none"/>',
  glossary: '<path d="M2.5 5.5h6.5a3 3 0 0 1 3 3V20a2.3 2.3 0 0 0-2.3-2.2H2.5z"/><path d="M21.5 5.5H15a3 3 0 0 0-3 3V20a2.3 2.3 0 0 1 2.3-2.2h7.2z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  bookMinistry: '<path d="M12 3 4.5 6v5.5c0 4.4 3.1 7.6 7.5 9.5 4.4-1.9 7.5-5.1 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
};

function Ico({ name, className }: { name: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className ?? "h-6 w-6"}
      dangerouslySetInnerHTML={{ __html: ICONS[name] ?? "" }}
    />
  );
}

export default function Home() {
  const t = SITE.teacher;
  const contents = Object.values(LESSON_CONTENT);
  const pagesCount = contents.reduce((a, c) => a + (c.interactive?.pages.length ?? 0), 0);
  const audioCount = contents.reduce(
    (a, c) =>
      a +
      (c.interactive?.pages.filter((p) => p.audioAr).length ?? 0) +
      (c.interactive?.pages.filter((p) => p.audioEn).length ?? 0),
    0,
  );
  const quizCount = contents.reduce(
    (a, c) => a + c.quiz.mcq.length + c.quiz.tf.length + c.quiz.fill.length + c.quiz.essay.length,
    0,
  );
  const n = (x: number) => x.toLocaleString("en-US");

  const stats = [
    { v: n(UNITS.length), l: "وحدات دراسية" },
    { v: n(TOTAL_LESSONS), l: "درسًا كاملًا" },
    { v: n(pagesCount), l: "صفحة شرح تفاعلي" },
    { v: n(audioCount), l: "تسجيلًا صوتيًا" },
    { v: n(glossary.total), l: "مصطلحًا في القاموس" },
    { v: n(quizCount), l: "سؤالًا وتدريبًا" },
  ];

  const features = [
    {
      icon: "book",
      title: "شرح كامل لكل درس",
      text: "شرح مفصّل بالجداول والأمثلة وأهداف الدرس، جاهز للمذاكرة والمراجعة قبل الامتحان.",
    },
    {
      icon: "audio",
      title: "شرح تفاعلي مسموع",
      text: `${n(pagesCount)} صفحة مصوّرة مع تسجيل صوتي لكل صفحة بالعربية والإنجليزية، ونص مكتوب لكل صفحة.`,
    },
    {
      icon: "quiz",
      title: "بنك أسئلة وتدريبات",
      text: `${n(quizCount)} سؤالًا بنماذج إجابات: اختيار من متعدد، وصح وخطأ، وأكمل، وأسئلة مقالية — بتصحيح فوري.`,
    },
    {
      icon: "glossary",
      title: "قاموس المصطلحات",
      text: `${n(glossary.total)} مصطلحًا بالعربية والإنجليزية مع شرح مبسّط وبحث فوري وتصفية حسب الوحدة.`,
    },
    {
      icon: "user",
      title: "حساب طالب ومتابعة التقدم",
      text: "أنشئ حسابك باسم المستخدم أو رقم التليفون، وعلّم الدروس التي أنهيتها لمتابعة تقدّمك.",
    },
    {
      icon: "bookMinistry",
      title: "كتاب الوزارة والمواقع الرسمية",
      text: "روابط مباشرة لكتاب البرمجة والذكاء الاصطناعي ومكتبة البكالوريا المصرية بوزارة التربية والتعليم.",
    },
  ];

  return (
    <main>
      {/* البطل */}
      <section className="relative overflow-hidden hero-bg">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-24 pt-12 lg:grid-cols-[1.15fr_.85fr] lg:pb-28 lg:pt-16">
          <div className="text-white">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-gold/10 px-3.5 py-1.5 text-xs font-bold text-gold-2">
              البكالوريا المصرية · الصف الثاني الثانوي
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-5xl">
              منصة <span className="text-gold-2">المهندس محمد شاهين</span>
            </h1>
            <p className="mt-3 text-xl font-bold text-white sm:text-2xl">{SITE.subject}</p>
            <p className="mt-3 max-w-xl text-sm leading-8 text-slate-200 sm:text-base">
              {SITE.tagline}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/units" className="btn-gold">
                ابدأ الدراسة الآن
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M19 12H5M11 6l-6 6 6 6" />
                </svg>
              </Link>
              <Link href="/lessons/1-1" className="btn-outline-light">
                جرّب الشرح التفاعلي
              </Link>
              <Link href="/register" className="btn-outline-light">
                إنشاء حساب طالب
              </Link>
            </div>
            <div className="mt-8 flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={SITE.photo}
                alt={t.name}
                width={48}
                height={48}
                className="h-12 w-12 rounded-full object-cover object-top ring-2 ring-gold/70"
              />
              <div className="leading-tight">
                <div className="text-sm font-extrabold text-white">{t.name}</div>
                <div className="text-xs text-slate-300">
                  {t.role} — {t.org}
                </div>
              </div>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-sm">
            <div
              className="absolute -inset-4 rounded-[2.2rem] bg-gradient-to-br from-gold/30 via-transparent to-navy-3/50 blur-2xl"
              aria-hidden="true"
            />
            <div className="relative overflow-hidden rounded-[1.9rem] border border-gold/40 bg-white/5 p-2 shadow-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={SITE.photo}
                alt={t.name}
                width={760}
                height={1017}
                className="aspect-[3/4] w-full rounded-[1.5rem] object-cover object-top"
              />
              <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/10 bg-navy/85 px-4 py-3 backdrop-blur">
                <div className="text-[11px] font-semibold text-gold-2">إعداد وتقديم</div>
                <div className="text-sm font-extrabold text-white">{t.name}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* الإحصاءات */}
      <section className="relative z-10 mx-auto -mt-14 max-w-6xl px-4">
        <div className="card grid grid-cols-2 gap-4 p-5 sm:grid-cols-3 lg:grid-cols-6">
          {stats.map((s) => (
            <div key={s.l} className="text-center">
              <div className="text-2xl font-extrabold text-navy">{s.v}</div>
              <div className="mt-0.5 text-xs font-semibold text-muted">{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* المزايا */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="mb-8 text-center">
          <span className="text-xs font-extrabold text-gold">ماذا تجد داخل المنصة؟</span>
          <h2 className="mt-2 text-2xl font-extrabold text-navy sm:text-3xl">
            كل ما تحتاجه لمذاكرة المادة في مكان واحد
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-7 text-muted">
            المحتوى كله داخل المنصة: شرح مكتوب، وشرح تفاعلي مسموع، وتدريبات، ومصطلحات — بدون
            الحاجة للخروج منها.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <article key={f.title} className="card p-5">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-navy text-gold-2">
                <Ico name={f.icon} />
              </span>
              <h3 className="mt-4 text-base font-extrabold text-navy">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-7 text-muted">{f.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* الوحدات */}
      <section id="units" className="border-y border-line bg-white/60 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="text-xs font-extrabold text-gold">الخطة الدراسية</span>
              <h2 className="mt-1 text-2xl font-extrabold text-navy sm:text-3xl">
                الوحدات السبع والدروس الـ{TOTAL_LESSONS}
              </h2>
            </div>
            <Link href="/units" className="text-sm font-bold text-navy underline decoration-gold decoration-2 underline-offset-4 hover:text-navy-3">
              عرض كل الوحدات
            </Link>
          </div>

          {[1, 2].map((term) => (
            <div key={term} className="mb-10 last:mb-0">
              <div className="mb-4 flex items-center gap-2">
                <span className="inline-block h-2 w-2 rounded-full bg-gold" />
                <h3 className="text-sm font-extrabold text-navy">
                  {term === 1 ? "الترم الأول" : "الترم الثاني"}
                </h3>
                <span className="text-xs text-muted">
                  {term === 1 ? "الوحدات 1–4" : "الوحدات 5–7"}
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {UNITS.filter((u) => u.term === term).map((u) => (
                  <Link
                    key={u.unit}
                    href={`/units/${u.unit}`}
                    className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-gold"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-navy text-lg font-extrabold text-gold-2">
                        {u.unit}
                      </span>
                      <span className="rounded-full bg-cream px-2.5 py-1 text-[11px] font-bold text-muted">
                        {u.lessons.length} دروس
                      </span>
                    </div>
                    <h4 className="mt-3 text-base font-extrabold leading-snug text-navy transition-colors group-hover:text-navy-3">
                      {u.titleAr}
                    </h4>
                    <p className="mt-1.5 flex-1 text-xs leading-6 text-muted">{u.description}</p>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-gold">
                      استعرض الوحدة ←
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* عن المهندس */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="overflow-hidden rounded-3xl bg-navy text-white shadow-xl">
          <div className="grid lg:grid-cols-[.75fr_1.25fr]">
            <div className="relative flex items-center justify-center bg-gradient-to-bl from-navy-3/70 via-navy-2/40 to-navy p-8">
              <div
                className="absolute inset-0 bg-[radial-gradient(420px_260px_at_50%_0%,rgba(217,165,59,.22),transparent_70%)]"
                aria-hidden="true"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={SITE.photoAlt}
                alt={t.name}
                width={760}
                height={1017}
                className="relative h-60 w-60 rounded-3xl object-cover object-top shadow-2xl ring-4 ring-gold/50"
              />
            </div>
            <div className="p-7 sm:p-9">
              <span className="text-xs font-extrabold text-gold-2">عن صاحب المنصة</span>
              <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">{t.name}</h2>
              <p className="mt-1 text-sm font-semibold text-gold-2">
                {t.role} · {t.org}
              </p>
              <p className="mt-4 text-sm leading-8 text-slate-200">
                {t.bio} هذه المنصة تجمع منهج {SITE.subject} كلمة بكلمة: شرح كامل، وشرح تفاعلي
                مسموع، وتدريبات، ومصطلحات — كلها بين يديك.
              </p>
              <div className="mt-5 flex flex-wrap gap-2 text-sm">
                {t.phones.map((p) => (
                  <a
                    key={p}
                    href={`tel:${p}`}
                    dir="ltr"
                    className="rounded-xl border border-white/20 bg-white/5 px-3 py-1.5 font-semibold hover:bg-white/10"
                  >
                    {p}
                  </a>
                ))}
                <a
                  href={`mailto:${t.email}`}
                  dir="ltr"
                  className="rounded-xl border border-white/20 bg-white/5 px-3 py-1.5 font-semibold hover:bg-white/10"
                >
                  {t.email}
                </a>
              </div>
              <div className="mt-6">
                <div className="mb-2 text-xs font-extrabold text-gold-2">
                  كتاب الوزارة والمواقع الرسمية
                </div>
                <ul className="space-y-1.5 text-sm">
                  {SITE.ministryLinks.map((l) => (
                    <li key={l.href}>
                      <a
                        href={l.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-slate-200 underline decoration-gold/50 underline-offset-4 hover:text-white"
                      >
                        {l.label} ↗
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
