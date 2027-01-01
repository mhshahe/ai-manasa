"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { UNITS } from "@/lib/content";

// لوحة إحصائيات الاستخدام: رسوم بيانية بسيطة (SVG بدون مكتبات خارجية)
// من عدّادات analytics.adminCharts (آخر 30 يومًا، أعلى الدروس والصفحات، الإتمام، الإجماليات).

type Bucket = { views: number; plays: number; quizzes: number; seconds: number };

type PageRow = { slug: string; page: number; seconds: number };
type CompletionRow = { slug: string; done: number; students: number; percent: number };

type ChartData = {
  daily: ({ day: string } & Bucket)[];
  lessons: ({ slug: string } & Bucket)[];
  pages: PageRow[];
  completion: CompletionRow[];
  students: number;
  totals: { today: Bucket; week: Bucket; month: Bucket };
  hasData: boolean;
};

const LESSON_TITLE = new Map<string, string>(
  UNITS.flatMap((u) => u.lessons.map((l) => [l.code, l.titleAr] as const)),
);

const SERIES = [
  { key: "views" as const, label: "فتح الدروس", color: "#0a1d37" },
  { key: "plays" as const, label: "تشغيل الصوت", color: "#d9a53b" },
  { key: "quizzes" as const, label: "اختبارات مكتملة", color: "#10b981" },
];

const CHART_DAYS = 14;
const W = 720;
const H = 230;
const PAD_L = 34;
const PAD_R = 8;
const PAD_T = 12;
const PAD_B = 26;

function shortDay(day: string): string {
  const [, m, d] = day.split("-");
  return `${Number(d)}/${Number(m)}`;
}

function minutes(seconds: number): string {
  const m = seconds / 60;
  if (m < 60) return `${Math.round(m * 10) / 10} د`;
  return `${Math.round((m / 60) * 10) / 10} ساعة`;
}

export function AnalyticsPanel() {
  const data = useQuery(api.analytics.adminCharts) as ChartData | undefined;

  if (data === undefined) {
    return <p className="text-muted">جارٍ تحميل الإحصائيات…</p>;
  }

  const recent = data.daily.slice(-CHART_DAYS);
  const maxDay = Math.max(1, ...recent.map((d) => Math.max(d.views, d.plays, d.quizzes)));
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;
  const groupW = plotW / recent.length;
  const barW = Math.min(11, (groupW - 8) / SERIES.length);
  const groupInner = barW * SERIES.length + 2 * (SERIES.length - 1);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => ({
    f,
    value: Math.round(maxDay * f),
    y: PAD_T + plotH - plotH * f,
  }));
  const maxLesson = Math.max(1, ...data.lessons.map((l) => Math.max(l.views, l.plays, l.quizzes)));
  const doneBySlug = new Map(data.completion.map((c) => [c.slug, c]));
  const maxPageSeconds = Math.max(1, ...data.pages.map((p) => p.seconds));

  const rows: { label: string; bucket: Bucket }[] = [
    { label: "اليوم", bucket: data.totals.today },
    { label: "آخر 7 أيام", bucket: data.totals.week },
    { label: "آخر 30 يومًا", bucket: data.totals.month },
  ];

  return (
    <div className="space-y-6">
      <p className="text-sm leading-7 text-muted">
        إحصائيات استخدام المنصة: فتح الدروس، تشغيل التسجيلات الصوتية، مدة الاستماع لكل صفحة،
        إنهاء اختبارات «اختبر نفسك»، ونسبة إتمام الدروس — محسوبة على الخادم من آخر 30 يومًا
        (بتوقيت القاهرة).
      </p>

      {!data.hasData ? (
        <div className="card border-dashed p-6 text-center text-sm leading-7 text-muted">
          لا توجد بيانات استخدام بعد. ستظهر الأرقام والرسوم هنا تلقائيًا عندما يفتح الطلاب
          الدروس ويستمعون للصوت ويحلّون الاختبارات.
        </div>
      ) : null}

      <section className="card overflow-hidden p-4 sm:p-5">
        <h2 className="text-sm font-extrabold text-navy">الإجماليات</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b border-line text-xs text-muted">
                <th className="py-2 pe-3 text-start font-semibold">الفترة</th>
                {SERIES.map((s) => (
                  <th key={s.key} className="px-3 py-2 text-center font-semibold">
                    {s.label}
                  </th>
                ))}
                <th className="px-3 py-2 text-center font-semibold">مدة الاستماع</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label} className="border-b border-line/60 last:border-0">
                  <td className="py-2 pe-3 font-semibold text-navy">{r.label}</td>
                  {SERIES.map((s) => (
                    <td key={s.key} className="px-3 py-2 text-center font-extrabold text-navy">
                      {r.bucket[s.key]}
                    </td>
                  ))}
                  <td className="px-3 py-2 text-center font-extrabold text-navy">
                    {minutes(r.bucket.seconds)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {data.hasData ? (
        <>
          <section className="card p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-navy">
                النشاط اليومي — آخر {recent.length} يومًا
              </h2>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-muted">
                {SERIES.map((s) => (
                  <span key={s.key} className="inline-flex items-center gap-1.5">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-sm"
                      style={{ background: s.color }}
                    />
                    {s.label}
                  </span>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <svg
                viewBox={`0 0 ${W} ${H}`}
                role="img"
                aria-label="رسم أعمدة للنشاط اليومي على المنصة"
                className="h-auto w-full min-w-[560px]"
              >
                {ticks.map((t) => (
                  <g key={t.f}>
                    <line
                      x1={PAD_L}
                      x2={W - PAD_R}
                      y1={t.y}
                      y2={t.y}
                      stroke="#e6dfd1"
                      strokeWidth={1}
                      strokeDasharray={t.f === 0 ? undefined : "3 4"}
                    />
                    <text
                      x={PAD_L - 6}
                      y={t.y + 3.5}
                      textAnchor="end"
                      fontSize={10}
                      fill="#5b6b7d"
                    >
                      {t.value}
                    </text>
                  </g>
                ))}
                {recent.map((d, i) => {
                  const gx = PAD_L + i * groupW + (groupW - groupInner) / 2;
                  return (
                    <g key={d.day}>
                      {SERIES.map((s, si) => {
                        const value = d[s.key];
                        const h = (value / maxDay) * plotH;
                        const x = gx + si * (barW + 2);
                        return (
                          <g key={s.key}>
                            <rect
                              x={x}
                              y={PAD_T + plotH - h}
                              width={barW}
                              height={h}
                              rx={2}
                              fill={s.color}
                            >
                              <title>
                                {shortDay(d.day)} — {s.label}: {value}
                              </title>
                            </rect>
                          </g>
                        );
                      })}
                      {i % 2 === recent.length % 2 && (
                        <text
                          x={PAD_L + i * groupW + groupW / 2}
                          y={H - 8}
                          textAnchor="middle"
                          fontSize={10}
                          fill="#5b6b7d"
                        >
                          {shortDay(d.day)}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </section>

          <section className="card p-4 sm:p-5">
            <h2 className="mb-3 text-sm font-extrabold text-navy">
              أعلى الدروس استخدامًا (آخر 30 يومًا)
            </h2>
            {data.lessons.length === 0 ? (
              <p className="text-sm text-muted">لا توجد بيانات دروس بعد.</p>
            ) : (
              <ul className="space-y-3">
                {data.lessons.map((l) => {
                  const comp = doneBySlug.get(l.slug);
                  return (
                    <li key={l.slug}>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="min-w-0 font-bold text-navy">
                          {l.slug} — {LESSON_TITLE.get(l.slug) ?? "درس"}
                        </span>
                        <span className="flex shrink-0 flex-wrap items-center gap-2 text-muted">
                          <span className="rounded-full bg-cream px-2 py-0.5 font-bold text-navy">
                            فتح {l.views}
                          </span>
                          <span className="rounded-full bg-gold/20 px-2 py-0.5 font-bold text-navy">
                            صوت {l.plays}
                          </span>
                          <span className="rounded-full bg-sky-50 px-2 py-0.5 font-bold text-sky-800">
                            استماع {minutes(l.seconds)}
                          </span>
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">
                            اختبار {l.quizzes}
                          </span>
                          {comp ? (
                            <span className="rounded-full bg-cream px-2 py-0.5 font-bold text-navy">
                              إتمام {comp.percent}%
                            </span>
                          ) : null}
                        </span>
                      </div>
                      <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-cream">
                        {SERIES.map((s) => (
                          <div
                            key={s.key}
                            style={{
                              width: `${(l[s.key] / maxLesson) * 100 * 0.34}%`,
                              background: s.color,
                            }}
                          />
                        ))}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="card p-4 sm:p-5">
            <h2 className="mb-1 text-sm font-extrabold text-navy">
              أكثر صفحات الشرح استماعًا (آخر 30 يومًا)
            </h2>
            <p className="mb-3 text-xs text-muted">مجموع مدة الاستماع لكل صفحة.</p>
            {data.pages.length === 0 ? (
              <p className="text-sm text-muted">
                لا توجد بيانات استماع بعد. تُحتسب المدة تلقائيًا عند تشغيل صوت الشرح.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {data.pages.map((p) => (
                  <li key={`${p.slug}-${p.page}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-navy">
                        الدرس {p.slug} — صفحة {p.page}
                      </span>
                      <span className="rounded-full bg-sky-50 px-2 py-0.5 font-bold text-sky-800">
                        {minutes(p.seconds)}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-cream">
                      <div
                        className="h-full rounded-full bg-sky-500"
                        style={{ width: `${(p.seconds / maxPageSeconds) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-4 sm:p-5">
            <h2 className="mb-1 text-sm font-extrabold text-navy">
              نسبة إتمام الدروس (عدد حسابات الطلاب: {data.students})
            </h2>
            <p className="mb-3 text-xs text-muted">
              النسبة = الطلاب الذين علّموا الدرس كمكتمل ÷ كل حسابات الطلاب.
            </p>
            {data.completion.length === 0 ? (
              <p className="text-sm text-muted">
                لم يعلّم أي طالب درسًا كمكتمل بعد.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {data.completion.map((c) => (
                  <li key={c.slug}>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-navy">
                        {c.slug} — {LESSON_TITLE.get(c.slug) ?? "درس"}
                      </span>
                      <span className="text-muted">
                        <b className="text-navy">{c.done}</b> من {c.students} · {c.percent}%
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-cream">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${Math.min(100, c.percent)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
