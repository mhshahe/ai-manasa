"use client";

import Link from "next/link";
import { UNITS } from "@/lib/content";
import { nowMs } from "@/lib/format";

type ProgressRow = { lessonSlug: string; done: boolean; updatedAt: number };

const ALL_LESSONS = UNITS.flatMap((u) =>
  u.lessons.map((l) => ({ code: l.code, title: l.titleAr, unit: u.unit })),
);

const DAY_MS = 24 * 60 * 60 * 1000;

function dayNumber(ts: number): number {
  return Math.floor(ts / DAY_MS);
}

// خطة المذاكرة الأسبوعية: توزيع الدروس المتبقية على 7 أيام + هدف يومي لعدد الدروس.
export function StudyPlan({ progress }: { progress: ProgressRow[] }) {
  const doneMap = new Map(progress.map((p) => [p.lessonSlug, p.done]));
  const pending = ALL_LESSONS.filter((l) => !doneMap.get(l.code));
  const totalDone = ALL_LESSONS.length - pending.length;
  const perDay = Math.max(1, Math.ceil(pending.length / 7));
  const now = nowMs();
  const today = dayNumber(now);
  const doneToday = progress.filter(
    (p) => p.done && dayNumber(p.updatedAt) === today,
  ).length;

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now + i * DAY_MS);
    const label =
      i === 0
        ? "اليوم"
        : i === 1
          ? "غدًا"
          : new Intl.DateTimeFormat("ar-EG", { weekday: "long" }).format(d);
    const date = `${d.getDate()}/${d.getMonth() + 1}`;
    const lessons = pending.slice(i * perDay, (i + 1) * perDay);
    return { i, label, date, lessons };
  });

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">خطة المذاكرة</h2>
        <Link href="/units" className="text-sm font-semibold text-navy-3 hover:underline">
          كل الوحدات
        </Link>
      </div>

      {pending.length === 0 ? (
        <div className="card border-emerald-200 bg-emerald-50 p-5 text-sm font-semibold text-emerald-900">
          ✓ أنهيت كل الدروس ({ALL_LESSONS.length} درسًا). راجع بالبطاقات أو جرّب الاختبار الشامل.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="card p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span>
                هدف اليوم: <b className="text-navy">{perDay}</b>{" "}
                {perDay === 1 ? "درس" : "دروس"} — أنجزت اليوم:{" "}
                <b className={doneToday >= perDay ? "text-emerald-700" : "text-amber-700"}>
                  {doneToday}
                </b>
              </span>
              <span className="text-xs text-muted">
                أنجزت {totalDone} من {ALL_LESSONS.length} درسًا
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream">
              <div
                className="h-full rounded-full bg-gold transition-all"
                style={{ width: `${(totalDone / ALL_LESSONS.length) * 100}%` }}
              />
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${Math.min(100, (doneToday / perDay) * 100)}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-muted">
              توزيع الدروس المتبقية ({pending.length}) على الأيام السبعة القادمة — علّم الدرس
              كمكتمل من القائمة أدناه أو من صفحة الدرس.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {days.map((d) => (
              <div
                key={d.i}
                className={
                  "card p-4 " + (d.i === 0 ? "border-gold ring-1 ring-gold/40" : "")
                }
              >
                <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold text-navy">
                    {d.label}
                  </span>
                  <span className="text-muted">{d.date}</span>
                </div>
                {d.lessons.length === 0 ? (
                  <p className="text-xs text-muted">مراجعة عامة / بطاقات المراجعة.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {d.lessons.map((l) => (
                      <li key={l.code} className="flex items-start gap-1.5">
                        <span className="mt-0.5 rounded bg-cream px-1.5 py-0.5 font-bold text-navy">
                          {l.code}
                        </span>
                        <Link
                          href={`/lessons/${l.code}`}
                          className="min-w-0 font-semibold leading-6 text-ink hover:text-navy-3 hover:underline"
                        >
                          {l.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
