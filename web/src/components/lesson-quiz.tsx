"use client";

import { useEffect, useRef, useState } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { CONVEX_CONFIGURED } from "@/lib/convex-ready";
import type { LessonQuiz as LessonQuizData } from "@/generated/lessons";

function norm(s: string): string {
  return s
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

type AttemptRow = { correct: number; total: number; createdAt: number };

// اختبار «اختبر نفسك»: تصحيح فوري، وحفظ النتيجة في حساب الطالب عند إنهاء الأسئلة الموضوعية.
export function LessonQuiz({ quiz, code }: { quiz: LessonQuizData; code: string }) {
  if (!CONVEX_CONFIGURED) {
    return <QuizView quiz={quiz} code={code} attempts={[]} isAuthenticated={false} />;
  }
  return <ConnectedQuiz quiz={quiz} code={code} />;
}

function ConnectedQuiz({ quiz, code }: { quiz: LessonQuizData; code: string }) {
  const { isAuthenticated } = useConvexAuth();
  const attempts = useQuery(api.learning.myAttempts, isAuthenticated ? {} : "skip");
  const saveAttempt = useMutation(api.learning.saveAttempt);
  const track = useMutation(api.analytics.track);
  const mine = (attempts ?? []).filter((a) => a.lessonSlug === code);
  return (
    <QuizView
      quiz={quiz}
      code={code}
      attempts={mine}
      isAuthenticated={isAuthenticated}
      onSave={async (correct, total) => {
        await saveAttempt({ lessonSlug: code, correct, total });
      }}
      onTrackDone={() => {
        void Promise.resolve(track({ type: "quiz_done", lessonSlug: code })).catch(() => {});
      }}
    />
  );
}

function QuizView({
  quiz,
  code,
  attempts,
  isAuthenticated,
  onSave,
  onTrackDone,
}: {
  quiz: LessonQuizData;
  code: string;
  attempts: AttemptRow[];
  isAuthenticated: boolean;
  onSave?: (correct: number, total: number) => Promise<void>;
  onTrackDone?: () => void;
}) {
  const [mcqAns, setMcqAns] = useState<Record<number, number>>({});
  const [tfAns, setTfAns] = useState<Record<number, boolean>>({});
  const [fillDraft, setFillDraft] = useState<Record<number, string>>({});
  const [fillChecked, setFillChecked] = useState<Record<number, boolean>>({});
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const savedRef = useRef(false);
  const trackedRef = useRef(false);

  const totalObj = quiz.mcq.length + quiz.tf.length + quiz.fill.length;
  const answered =
    Object.keys(mcqAns).length + Object.keys(tfAns).length + Object.keys(fillChecked).length;
  const correct =
    quiz.mcq.filter((q, i) => mcqAns[i] === q.answer).length +
    quiz.tf.filter((q, i) => tfAns[i] === q.answer).length +
    quiz.fill.filter((q, i) => {
      if (!fillChecked[i]) return false;
      const alts = q.answer
        .split(/[\/|]| أو /)
        .map(norm)
        .filter(Boolean);
      return alts.includes(norm(fillDraft[i] ?? ""));
    }).length;

  // عند اكتمال الأسئلة الموضوعية: عدّاد الإنهاء (لكل الزوار) + حفظ النتيجة (للطلاب المسجَّلين).
  useEffect(() => {
    if (totalObj === 0 || answered < totalObj) return;
    if (onTrackDone && !trackedRef.current) {
      trackedRef.current = true;
      onTrackDone();
    }
    if (!onSave || !isAuthenticated || savedRef.current) return;
    savedRef.current = true;
    setSaveState("saving");
    onSave(correct, totalObj)
      .then(() => setSaveState("saved"))
      .catch(() => {
        savedRef.current = false;
        setSaveState("error");
      });
  }, [answered, totalObj, correct, isAuthenticated, onSave, onTrackDone]);

  const reset = () => {
    setMcqAns({});
    setTfAns({});
    setFillDraft({});
    setFillChecked({});
    savedRef.current = false;
    trackedRef.current = false;
    setSaveState("idle");
  };

  const best = attempts.reduce<AttemptRow | null>((b, a) => {
    if (!b) return a;
    return a.correct / a.total > b.correct / b.total ? a : b;
  }, null);

  if (totalObj === 0 && quiz.essay.length === 0) {
    return (
      <div className="card p-6 text-sm text-muted">
        لا توجد أسئلة محفوظة لهذا الدرس بعد.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div>
          <h3 className="text-base font-extrabold text-navy">اختبر نفسك في الدرس {code}</h3>
          <p className="text-xs text-muted">
            {totalObj} سؤالًا موضوعيًا
            {quiz.essay.length > 0 ? ` + ${quiz.essay.length} سؤالًا مقاليًا بنموذج إجابة` : ""} —
            الإجابة تظهر فورًا مع التوضيح.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {totalObj > 0 ? (
            <span className="rounded-full bg-cream px-3 py-1.5 text-xs font-bold text-navy">
              صحيح {correct} / {totalObj} · أجبت {answered}
            </span>
          ) : null}
          <button
            type="button"
            onClick={reset}
            className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-muted hover:bg-cream hover:text-navy"
          >
            إعادة المحاولة
          </button>
        </div>
      </div>

      {totalObj > 0 ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
          {attempts.length > 0 && best ? (
            <span>
              أفضل نتيجة لك: <b className="text-navy">{best.correct} / {best.total}</b> · عدد
              المحاولات: <b className="text-navy">{attempts.length}</b>
            </span>
          ) : (
            <span>النتيجة تُحفظ تلقائيًا في حسابك عند إكمال الأسئلة.</span>
          )}
          {saveState === "saving" ? (
            <span className="font-semibold text-navy-3">جارٍ حفظ النتيجة…</span>
          ) : saveState === "saved" ? (
            <span className="font-semibold text-emerald-700">✓ تم حفظ النتيجة في حسابك.</span>
          ) : saveState === "error" ? (
            <span className="font-semibold text-red-700">تعذّر حفظ النتيجة. حاول مرة أخرى.</span>
          ) : null}
        </div>
      ) : null}

      {quiz.mcq.length > 0 ? (
        <section className="space-y-3">
          <h4 className="text-sm font-extrabold text-navy">
            أولًا: اختر الإجابة الصحيحة ({quiz.mcq.length})
          </h4>
          {quiz.mcq.map((q, qi) => {
            const picked = mcqAns[qi];
            const done = picked !== undefined;
            return (
              <div key={qi} className="card p-4 sm:p-5">
                <p className="mb-3 font-semibold leading-8 text-ink">
                  <span className="me-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-cream text-xs font-bold text-navy">
                    {qi + 1}
                  </span>
                  {q.stem}
                </p>
                <div className="grid gap-2">
                  {q.options.map((opt, oi) => {
                    const isAnswer = oi === q.answer;
                    const isPicked = picked === oi;
                    let cls = "border-line bg-white text-ink hover:border-gold hover:bg-cream";
                    if (done) {
                      if (isAnswer) cls = "border-emerald-400 bg-emerald-50 text-emerald-900";
                      else if (isPicked) cls = "border-red-300 bg-red-50 text-red-800";
                      else cls = "border-line bg-white text-muted";
                    }
                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={done}
                        onClick={() => setMcqAns((s) => ({ ...s, [qi]: oi }))}
                        className={
                          "flex items-start gap-2 rounded-xl border px-3 py-2 text-start text-sm leading-7 transition " +
                          cls
                        }
                      >
                        <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[11px] font-bold">
                          {["أ", "ب", "ج", "د", "هـ"][oi] ?? oi + 1}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
                {done ? (
                  <div
                    className={
                      "mt-3 rounded-xl border p-3 text-sm leading-7 " +
                      (picked === q.answer
                        ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                        : "border-amber-200 bg-amber-50 text-amber-900")
                    }
                  >
                    <span className="font-bold">
                      {picked === q.answer ? "✓ إجابة صحيحة. " : "✗ إجابة غير صحيحة. "}
                    </span>
                    {q.explain}
                  </div>
                ) : null}
              </div>
            );
          })}
        </section>
      ) : null}

      {quiz.tf.length > 0 ? (
        <section className="space-y-3">
          <h4 className="text-sm font-extrabold text-navy">
            ثانيًا: صح أم خطأ ({quiz.tf.length})
          </h4>
          {quiz.tf.map((q, qi) => {
            const picked = tfAns[qi];
            const done = picked !== undefined;
            const ok = done && picked === q.answer;
            return (
              <div key={qi} className="card p-4 sm:p-5">
                <p className="mb-3 font-semibold leading-8 text-ink">
                  <span className="me-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-cream text-xs font-bold text-navy">
                    {qi + 1}
                  </span>
                  {q.text}
                </p>
                <div className="flex gap-2">
                  {[true, false].map((v) => {
                    const isPicked = picked === v;
                    let cls = "border-line bg-white text-ink hover:border-gold hover:bg-cream";
                    if (done) {
                      if (v === q.answer) cls = "border-emerald-400 bg-emerald-50 text-emerald-900";
                      else if (isPicked) cls = "border-red-300 bg-red-50 text-red-800";
                      else cls = "border-line bg-white text-muted";
                    }
                    return (
                      <button
                        key={String(v)}
                        type="button"
                        disabled={done}
                        onClick={() => setTfAns((s) => ({ ...s, [qi]: v }))}
                        className={
                          "min-w-24 rounded-xl border px-4 py-2 text-sm font-bold transition " + cls
                        }
                      >
                        {v ? "صح" : "خطأ"}
                      </button>
                    );
                  })}
                </div>
                {done ? (
                  <div
                    className={
                      "mt-3 rounded-xl border p-3 text-sm leading-7 " +
                      (ok
                        ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                        : "border-amber-200 bg-amber-50 text-amber-900")
                    }
                  >
                    <span className="font-bold">
                      {ok ? "✓ إجابة صحيحة. " : `✗ الإجابة الصحيحة: ${q.answer ? "صح" : "خطأ"}. `}
                    </span>
                    {q.correction}
                  </div>
                ) : null}
              </div>
            );
          })}
        </section>
      ) : null}

      {quiz.fill.length > 0 ? (
        <section className="space-y-3">
          <h4 className="text-sm font-extrabold text-navy">
            ثالثًا: أكمل المكان الفارغ ({quiz.fill.length})
          </h4>
          {quiz.fill.map((q, qi) => {
            const checked = Boolean(fillChecked[qi]);
            const alts = q.answer
              .split(/[\/|]| أو /)
              .map(norm)
              .filter(Boolean);
            const ok = checked && alts.includes(norm(fillDraft[qi] ?? ""));
            const check = () => {
              if (!(fillDraft[qi] ?? "").trim()) return;
              setFillChecked((s) => ({ ...s, [qi]: true }));
            };
            return (
              <div key={qi} className="card p-4 sm:p-5">
                <p className="mb-3 font-semibold leading-8 text-ink">
                  <span className="me-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-cream text-xs font-bold text-navy">
                    {qi + 1}
                  </span>
                  {q.text}
                </p>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={fillDraft[qi] ?? ""}
                    onChange={(e) => {
                      setFillDraft((s) => ({ ...s, [qi]: e.target.value }));
                      setFillChecked((s) => ({ ...s, [qi]: false }));
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        check();
                      }
                    }}
                    disabled={checked && ok}
                    placeholder="اكتب الإجابة هنا"
                    className="field max-w-xs"
                  />
                  <button
                    type="button"
                    onClick={check}
                    disabled={!(fillDraft[qi] ?? "").trim()}
                    className="rounded-xl bg-navy px-4 py-2 text-sm font-bold text-white hover:bg-navy-2 disabled:opacity-40"
                  >
                    تحقق
                  </button>
                </div>
                {checked ? (
                  <div
                    className={
                      "mt-3 rounded-xl border p-3 text-sm leading-7 " +
                      (ok
                        ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                        : "border-amber-200 bg-amber-50 text-amber-900")
                    }
                  >
                    {ok ? (
                      <span className="font-bold">✓ إجابة صحيحة.</span>
                    ) : (
                      <>
                        <span className="font-bold">✗ الإجابة الصحيحة: </span>
                        {q.answer}
                      </>
                    )}
                  </div>
                ) : null}
              </div>
            );
          })}
        </section>
      ) : null}

      {quiz.essay.length > 0 ? (
        <section className="space-y-3">
          <h4 className="text-sm font-extrabold text-navy">
            رابعًا: أسئلة مقالية بنموذج إجابة ({quiz.essay.length})
          </h4>
          {quiz.essay.map((q, qi) => (
            <details key={qi} className="card group p-4 sm:p-5">
              <summary className="cursor-pointer list-none font-semibold leading-8 text-ink marker:hidden">
                <span className="me-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-cream text-xs font-bold text-navy">
                  {qi + 1}
                </span>
                {q.prompt}
                <span className="mt-1 block text-xs font-semibold text-navy-3 group-open:hidden">
                  اعرض نموذج الإجابة ▾
                </span>
              </summary>
              <div className="mt-3 whitespace-pre-line rounded-xl border border-line bg-[#fdfcf9] p-4 text-sm leading-8 text-ink">
                {q.model || "—"}
              </div>
            </details>
          ))}
        </section>
      ) : null}
    </div>
  );
}
