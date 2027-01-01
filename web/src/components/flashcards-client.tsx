"use client";

import { useMemo, useState } from "react";

type Term = { unit: number; lesson: string; ar: string; en: string; mean: string };

// بطاقات المراجعة: بطاقة واحدة في كل مرة، اقلبها للتحقق، وعلّم ما تعرفه.
export function FlashcardsClient({ terms }: { terms: Term[] }) {
  const [unit, setUnit] = useState<number | "all">("all");
  const [known, setKnown] = useState<Set<number>>(new Set());
  const [review, setReview] = useState<Set<number>>(new Set());
  const [order, setOrder] = useState<number[] | null>(null);
  const [flipped, setFlipped] = useState(false);

  const units = useMemo(
    () => Array.from(new Set(terms.map((t) => t.unit))).sort((a, b) => a - b),
    [terms],
  );

  // فهرس البطاقات في النطاق المختار (مع خلط عند بدء مجموعة جديدة).
  const deck = useMemo(() => {
    const base = terms
      .map((t, i) => ({ t, i }))
      .filter(({ t }) => unit === "all" || t.unit === unit)
      .map(({ i }) => i);
    if (!order) return base;
    const baseSet = new Set(base);
    const kept = order.filter((i) => baseSet.has(i));
    for (const i of base) if (!kept.includes(i)) kept.push(i);
    return kept;
  }, [terms, unit, order]);

  const [pos, setPos] = useState(0);
  const total = deck.length;
  const currentIndex = total > 0 ? deck[Math.min(Math.max(pos, 0), total - 1)] : -1;
  const card = currentIndex >= 0 ? terms[currentIndex] : null;

  const knownCount = deck.filter((i) => known.has(i)).length;

  const changeUnit = (u: number | "all") => {
    setUnit(u);
    setOrder(null);
    setPos(0);
    setFlipped(false);
  };

  const shuffle = () => {
    const arr = deck.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    setOrder(arr);
    setPos(0);
    setFlipped(false);
  };

  const next = () => {
    setFlipped(false);
    setPos((p) => (total === 0 ? 0 : (Math.min(p, total - 1) + 1) % total));
  };
  const prev = () => {
    setFlipped(false);
    setPos((p) => (total === 0 ? 0 : (Math.min(p, total - 1) - 1 + total) % total));
  };

  const markKnown = () => {
    if (currentIndex < 0) return;
    setKnown((s) => new Set(s).add(currentIndex));
    setReview((s) => {
      const n = new Set(s);
      n.delete(currentIndex);
      return n;
    });
    next();
  };
  const markReview = () => {
    if (currentIndex < 0) return;
    setReview((s) => new Set(s).add(currentIndex));
    setKnown((s) => {
      const n = new Set(s);
      n.delete(currentIndex);
      return n;
    });
    next();
  };

  return (
    <div>
      <div className="card mb-5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => changeUnit("all")}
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
                onClick={() => changeUnit(u)}
                className={
                  "rounded-lg px-3 py-1.5 text-xs font-bold transition " +
                  (unit === u ? "bg-navy text-white" : "bg-cream text-muted hover:text-navy")
                }
              >
                الوحدة {u}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={shuffle}
            className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-bold text-navy hover:bg-cream"
          >
            خلط البطاقات
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
          <span>
            البطاقة {total === 0 ? 0 : Math.min(pos + 1, total)} من {total}
          </span>
          <span className="font-semibold text-emerald-700">أعرفها: {knownCount}</span>
          <span className="font-semibold text-amber-700">أراجعها: {review.size}</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all"
            style={{ width: `${total > 0 ? (knownCount / total) * 100 : 0}%` }}
          />
        </div>
      </div>

      {card ? (
        <section className="card p-6 text-center sm:p-8">
          <div className="mb-3 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="rounded-full bg-cream px-2.5 py-0.5 font-bold text-muted">
              الوحدة {card.unit} · الدرس {card.lesson}
            </span>
            {known.has(currentIndex) ? (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-700">
                تعرفها ✓
              </span>
            ) : review.has(currentIndex) ? (
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-bold text-amber-700">
                تحتاج مراجعة
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="mx-auto block w-full max-w-xl rounded-2xl border border-line bg-[#fdfcf9] p-6 text-center transition hover:border-gold"
            aria-label="اقلب البطاقة"
          >
            <div className="text-2xl font-extrabold leading-relaxed text-navy">{card.ar}</div>
            {flipped ? (
              <div className="mt-4 border-t border-dashed border-line pt-4">
                <div
                  dir="ltr"
                  className="text-base font-bold tracking-tight text-[#a1741f]"
                >
                  {card.en}
                </div>
                <div
                  className="lesson-prose lesson-prose-sm mt-3 text-start"
                  dangerouslySetInnerHTML={{ __html: card.mean }}
                />
              </div>
            ) : (
              <div className="mt-4 text-xs font-semibold text-muted">
                اضغط لقلب البطاقة ورؤية المعنى
              </div>
            )}
          </button>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={prev}
              className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold text-navy hover:bg-cream"
            >
              السابقة
            </button>
            <button
              type="button"
              onClick={markReview}
              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-800 hover:bg-amber-100"
            >
              أراجعها لاحقًا
            </button>
            <button
              type="button"
              onClick={markKnown}
              className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-800 hover:bg-emerald-100"
            >
              أعرفها ✓
            </button>
            <button
              type="button"
              onClick={next}
              className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold text-navy hover:bg-cream"
            >
              التالية
            </button>
          </div>
        </section>
      ) : (
        <div className="card p-8 text-center text-sm text-muted">لا توجد بطاقات في هذه الوحدة.</div>
      )}

      {review.size > 0 ? (
        <p className="mt-4 text-center text-xs text-muted">
          لديك {review.size} بطاقة تحتاج مراجعة — اضغط «خلط البطاقات» ثم كرر حتى تعرفها كلها.
        </p>
      ) : null}
    </div>
  );
}
