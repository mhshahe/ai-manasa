"use client";

import { useMemo, useState } from "react";

type Term = {
  unit: number;
  lesson: string;
  ar: string;
  en: string;
  mean: string;
  search: string;
};

export function GlossaryClient({
  terms,
  extraHtml,
}: {
  terms: Term[];
  extraHtml: string;
}) {
  const [q, setQ] = useState("");
  const [unit, setUnit] = useState<number | "all">("all");

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return terms.filter((t) => {
      if (unit !== "all" && t.unit !== unit) return false;
      if (!needle) return true;
      return (
        t.search.includes(needle) ||
        t.ar.toLowerCase().includes(needle) ||
        t.en.toLowerCase().includes(needle)
      );
    });
  }, [terms, q, unit]);

  const units = useMemo(
    () => Array.from(new Set(terms.map((t) => t.unit))).sort((a, b) => a - b),
    [terms],
  );

  return (
    <div>
      <div className="card mb-6 p-4 sm:p-5">
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold text-navy">ابحث عن مصطلح</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="اكتب المصطلح بالعربية أو الإنجليزية أو جزءًا من المعنى…"
            className="field"
          />
        </label>
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setUnit("all")}
            className={
              "rounded-lg px-3 py-1.5 text-xs font-bold transition " +
              (unit === "all" ? "bg-navy text-white" : "bg-cream text-muted hover:text-navy")
            }
          >
            كل الوحدات
          </button>
          {units.map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => setUnit(u)}
              className={
                "rounded-lg px-3 py-1.5 text-xs font-bold transition " +
                (unit === u ? "bg-navy text-white" : "bg-cream text-muted hover:text-navy")
              }
            >
              الوحدة {u}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">
          النتائج: {filtered.length} من {terms.length} مصطلحًا
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted">
          لا توجد مصطلحات مطابقة لبحثك. جرّب كلمة أخرى.
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((t) => (
            <article key={`${t.lesson}-${t.ar}`} className="card p-4 sm:p-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-navy">{t.ar}</h3>
                <span className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-bold text-muted">
                  الوحدة {t.unit} · الدرس {t.lesson}
                </span>
              </div>
              <div
                dir="ltr"
                className="mb-2 text-start text-sm font-bold tracking-tight text-[#a1741f]"
              >
                {t.en}
              </div>
              <div
                className="lesson-prose lesson-prose-sm"
                dangerouslySetInnerHTML={{ __html: t.mean }}
              />
            </article>
          ))}
        </div>
      )}

      {extraHtml ? (
        <details className="card mt-8 p-5">
          <summary className="cursor-pointer text-sm font-extrabold text-navy">
            مصطلحات يسهل الخلط بينها — اضغط للعرض
          </summary>
          <div
            className="lesson-prose lesson-prose-sm mt-4"
            dangerouslySetInnerHTML={{ __html: extraHtml }}
          />
        </details>
      ) : null}
    </div>
  );
}
