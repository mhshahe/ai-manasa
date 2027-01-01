"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useAuthToken } from "@convex-dev/auth/react";
import { api } from "../../../convex/_generated/api";
import { CONVEX_CONFIGURED } from "@/lib/convex-ready";
import { SetupNotice } from "@/components/setup-notice";
import { UNITS } from "@/lib/content";
import { formatDateAr } from "@/lib/format";

const EXAM_SECONDS = 15 * 60;
const MAX_MCQ = 20;
const MAX_TF = 10;

type ExamQuestion =
  | {
      type: "mcq";
      code: string;
      stem: string;
      options: string[];
      answer: number;
      explain: string;
    }
  | {
      type: "tf";
      code: string;
      text: string;
      answer: boolean;
      correction: string;
    };

const LESSON_TITLE = new Map<string, string>(
  UNITS.flatMap((u) => u.lessons.map((l) => [l.code, l.titleAr] as const)),
);

type PoolMcq = { stem: string; options: string[]; answer: number; explain: string };
type PoolTf = { text: string; answer: boolean; correction: string };
type PoolLesson = { code: string; unit: number; mcq: PoolMcq[]; tf: PoolTf[] };

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function clock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function ExamsPage() {
  if (!CONVEX_CONFIGURED) return <SetupNotice />;
  return <ExamsView />;
}

function ExamsView() {
  const { isAuthenticated, isLoading: authLoading } = useConvexAuth();
  const token = useAuthToken();
  const access = useQuery(api.billing.myAccess);
  const me = useQuery(api.users.me);
  const attempts = useQuery(api.learning.myAttempts, isAuthenticated ? {} : "skip");
  const saveAttempt = useMutation(api.learning.saveAttempt);

  const [scope, setScope] = useState<"all" | number>("all");
  const [phase, setPhase] = useState<"setup" | "running" | "done">("setup");
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number | boolean>>({});
  const [remaining, setRemaining] = useState(EXAM_SECONDS);
  const finishingRef = useRef(false);
  const [score, setScore] = useState<{ correct: number; total: number } | null>(null);
  const [whatsappUrl, setWhatsappUrl] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [bank, setBank] = useState<PoolLesson[] | null>(null);
  const [poolError, setPoolError] = useState(false);

  // بنك الأسئلة يُجلب من الخادم بعد فحص الصلاحية (لا تُرسل أسئلة الدروس المحمية مع الصفحة).
  useEffect(() => {
    if (authLoading) return;
    let alive = true;
    const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
    fetch("/api/exams", { headers, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("http"))))
      .then((json: { lessons: PoolLesson[] }) => {
        if (alive) setBank(json.lessons);
      })
      .catch(() => {
        if (alive) setPoolError(true);
      });
    return () => {
      alive = false;
    };
    // نعتمد على حالة الدخول فقط حتى لا يُجلب البنك من جديد عند تجديد رمز الجلسة.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isAuthenticated]);

  const availableLessons = (bank ?? []).filter((l) => l.mcq.length + l.tf.length > 0);
  const availableUnits = Array.from(new Set(availableLessons.map((l) => l.unit))).sort(
    (a, b) => a - b,
  );

  const pool = availableLessons.filter((l) => scope === "all" || l.unit === scope);
  const poolMcq = pool.reduce((a, l) => a + l.mcq.length, 0);
  const poolTf = pool.reduce((a, l) => a + l.tf.length, 0);
  const examSize = Math.min(MAX_MCQ, poolMcq) + Math.min(MAX_TF, poolTf);

  const finishExam = () => {
    let correct = 0;
    questions.forEach((q, i) => {
      const a = answers[i];
      if (a === q.answer) correct++;
    });
    const total = questions.length;
    setScore({ correct, total });
    setPhase("done");
    if (isAuthenticated) {
      setSaveState("saving");
      saveAttempt({ lessonSlug: "exam", correct, total })
        .then(() => setSaveState("saved"))
        .catch(() => setSaveState("error"));
    }
    const studentName = me?.name ?? "طالب";
    const studentUser = me?.username ?? "—";
    const studentPhone = me?.phone ?? "—";
    const scopeLabel = scope === "all" ? "كل الدروس" : `الوحدة ${scope}`;
    const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
    const msg =
      "نتيجة اختبار شامل\n" +
      "الطالب: " + studentName + "\n" +
      "اسم المستخدم: " + studentUser + "\n" +
      "الهاتف: " + studentPhone + "\n" +
      "نطاق الاختبار: " + scopeLabel + "\n" +
      "النتيجة: " + correct + " / " + total + " (" + pct + "%)\n" +
      "عدد الأسئلة: " + total;
    const url = "https://wa.me/201043647668?text=" + encodeURIComponent(msg);
    setWhatsappUrl(url);
    try { window.open(url, "_blank"); } catch (e) {}
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // مؤقت الاختبار: يعد تنازليًا أثناء الحل ثم يسلّم تلقائيًا عند انتهاء الوقت.
  useEffect(() => {
    if (phase !== "running") return;
    if (remaining <= 0) {
      if (finishingRef.current) return;
      finishingRef.current = true;
      const id = window.setTimeout(() => finishExam(), 0);
      return () => window.clearTimeout(id);
    }
    const t = window.setTimeout(() => setRemaining((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, remaining]);

  const start = () => {
    const mcqs: ExamQuestion[] = pool.flatMap((l) =>
      l.mcq.map((q) => ({
        type: "mcq" as const,
        code: l.code,
        stem: q.stem,
        options: q.options,
        answer: q.answer,
        explain: q.explain,
      })),
    );
    const tfs: ExamQuestion[] = pool.flatMap((l) =>
      l.tf.map((q) => ({
        type: "tf" as const,
        code: l.code,
        text: q.text,
        answer: q.answer,
        correction: q.correction,
      })),
    );
    const picked = [...shuffle(mcqs).slice(0, MAX_MCQ), ...shuffle(tfs).slice(0, MAX_TF)];
    if (picked.length === 0) return;
    setQuestions(picked);
    setAnswers({});
    setScore(null);
    setSaveState("idle");
    finishingRef.current = false;
    setRemaining(EXAM_SECONDS);
    setPhase("running");
    window.scrollTo({ top: 0 });
  };

  const answeredCount = questions.filter((_, i) => answers[i] !== undefined).length;
  const examAttempts = (attempts ?? []).filter((a) => a.lessonSlug === "exam");

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <section className="relative mb-8 overflow-hidden rounded-3xl hero-bg px-6 py-9 text-white sm:px-10">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative">
          <span className="text-xs font-extrabold text-gold-2">اختبر مستواك</span>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">الاختبار الشامل</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-200">
            اختبار تجريبي بمؤقّت: أسئلة اختيار من متعدد وصح/خطأ عشوائية من الدروس المتاحة لك
            ({MAX_MCQ} اختيار + {MAX_TF} صح/خطأ كحد أقصى)، ومدته {EXAM_SECONDS / 60} دقيقة. تظهر
            النتيجة مع شرح كل إجابة، وتُحفظ نتيجتك في حسابك.
          </p>
        </div>
      </section>

      {poolError ? (
        <div className="card p-8 text-center text-sm text-muted">
          <p>تعذّر تحميل بنك الأسئلة. تحقق من الاتصال بالإنترنت وحاول مرة أخرى.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-navy mt-4 text-sm"
          >
            إعادة المحاولة
          </button>
        </div>
      ) : access === undefined || bank === null ? (
        <div className="card p-8 text-center text-sm text-muted">جارٍ التحميل…</div>
      ) : phase === "setup" ? (
        <div className="space-y-6">
          {availableLessons.length === 0 ? (
            <div className="card p-8 text-center">
              <p className="text-sm font-semibold text-navy">
                {access.blocked
                  ? "حسابك موقوف حاليًا، ولا يمكن أداء الاختبارات."
                  : "لا توجد اختبارات متاحة لك حاليًا."}
              </p>
              {!access.blocked ? (
                <p className="mt-1 text-sm text-muted">
                  الاختبار الشامل يستخدم أسئلة الدروس والاختبارات المفتوحة في اشتراكك.{" "}
                  <Link href="/pricing" className="font-bold text-navy-3 underline">
                    تصفّح الباقات
                  </Link>
                </p>
              ) : null}
            </div>
          ) : (
            <>
              <div className="card space-y-4 p-5">
                <label className="block text-sm">
                  <span className="mb-1.5 block font-bold text-navy">نطاق الاختبار</span>
                  <select
                    value={scope === "all" ? "all" : String(scope)}
                    onChange={(e) =>
                      setScope(e.target.value === "all" ? "all" : Number(e.target.value))
                    }
                    className="field max-w-sm"
                  >
                    <option value="all">كل الدروس المتاحة لي</option>
                    {availableUnits.map((u) => (
                      <option key={u} value={u}>
                        الوحدة {u}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="text-sm leading-7 text-muted">
                  الدروس المتاحة: <b className="text-navy">{pool.length}</b> · بنك الأسئلة في
                  النطاق المختار: <b className="text-navy">{poolMcq}</b> اختيار من متعدد و{" "}
                  <b className="text-navy">{poolTf}</b> صح/خطأ. سيتكون الاختبار من{" "}
                  <b className="text-navy">{examSize}</b> سؤالًا عشوائيًا.
                </p>
                <button
                  type="button"
                  onClick={start}
                  disabled={examSize === 0}
                  className="btn-gold text-sm disabled:opacity-50"
                >
                  ابدأ الاختبار ({EXAM_SECONDS / 60} دقيقة)
                </button>
                {examAttempts.length > 0 ? (
                  <p className="text-xs text-muted">
                    آخر نتيجة: {examAttempts[0].correct} / {examAttempts[0].total} —{" "}
                    {formatDateAr(examAttempts[0].createdAt)}
                  </p>
                ) : null}
              </div>
              <p className="text-xs leading-6 text-muted">
                نصيحة: ابدأ بالأسئلة التي تعرفها، ولا تترك سؤالًا فارغًا — لا توجد خصومات. عند
                انتهاء الوقت يُسلَّم الاختبار تلقائيًا.
              </p>
            </>
          )}
        </div>
      ) : phase === "running" ? (
        <div className="space-y-5">
          <div className="sticky top-16 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white/95 p-3 shadow-sm backdrop-blur">
            <span
              className={
                "rounded-xl px-3 py-1.5 text-sm font-extrabold tabular-nums " +
                (remaining <= 120
                  ? "bg-red-50 text-red-700"
                  : "bg-cream text-navy")
              }
              role="timer"
              aria-live="off"
            >
              الوقت المتبقي: {clock(remaining)}
            </span>
            <span className="text-xs text-muted">
              أجبت {answeredCount} من {questions.length}
            </span>
            <button
              type="button"
              onClick={() => {
                if (
                  answeredCount < questions.length &&
                  !window.confirm("لم تُجب عن كل الأسئلة. هل تريد تسليم الاختبار الآن؟")
                ) {
                  return;
                }
                finishExam();
              }}
              className="rounded-xl bg-navy px-4 py-2 text-sm font-extrabold text-white hover:bg-navy-2"
            >
              تسليم الاختبار
            </button>
          </div>

          <ol className="space-y-4">
            {questions.map((q, i) => (
              <li key={i}>
                <QuestionCard
                  q={q}
                  index={i}
                  value={answers[i]}
                  onChange={(v) => setAnswers((s) => ({ ...s, [i]: v }))}
                />
              </li>
            ))}
          </ol>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                if (
                  answeredCount < questions.length &&
                  !window.confirm("لم تُجب عن كل الأسئلة. هل تريد تسليم الاختبار الآن؟")
                ) {
                  return;
                }
                finishExam();
              }}
              className="rounded-xl bg-navy px-5 py-2.5 text-sm font-extrabold text-white hover:bg-navy-2"
            >
              تسليم الاختبار
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="card p-6 text-center">
            <div className="text-sm font-bold text-muted">تم تسليم الاختبار</div>
            <p className="mt-2 text-sm text-muted">
              تم إرسال نتيجة الاختبار وبيانات الطالب إلى واتساب (01043647668). لا تظهر النتيجة على الشاشة.
            </p>
            {isAuthenticated ? (
              <p className="mt-2 text-xs font-semibold">
                {saveState === "saving"
                  ? "جارٍ حفظ النتيجة…"
                  : saveState === "saved"
                    ? "✓ تم حفظ النتيجة في حسابك."
                    : saveState === "error"
                      ? "تعذّر حفظ النتيجة."
                      : ""}
              </p>
            ) : null}
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold text-sm"
                >
                  فتح واتساب للتسليم
                </a>
              ) : null}
              <button type="button" onClick={() => setPhase("setup")} className="btn-navy text-sm">
                اختبار جديد
              </button>
              {isAuthenticated ? (
                <Link href="/student" className="btn-outline-light !border-line !text-navy text-sm">
                  لوحة الطالب
                </Link>
              ) : (
                <Link href="/login" className="btn-gold text-sm">
                  تسجيل الدخول
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

// تقرير نقاط الضعف: تجميع الأسئلة الخاطئة/غير المجابة حسب الدرس مع رابط مراجعة كل درس.
function WeakPoints({
  questions,
  answers,
}: {
  questions: ExamQuestion[];
  answers: Record<number, number | boolean>;
}) {
  const wrong = new Map<string, number>();
  questions.forEach((q, i) => {
    if (answers[i] !== q.answer) wrong.set(q.code, (wrong.get(q.code) ?? 0) + 1);
  });
  const rows = [...wrong.entries()].sort((a, b) => b[1] - a[1]);
  if (rows.length === 0) {
    return (
      <div className="card border-emerald-200 bg-emerald-50 p-5 text-sm font-semibold text-emerald-900">
        ✓ لا توجد نقاط ضعف: أجبت إجابة صحيحة عن كل أسئلة هذا الاختبار.
      </div>
    );
  }
  return (
    <section className="card p-5">
      <h2 className="text-lg font-extrabold text-navy">تقرير نقاط الضعف</h2>
      <p className="mt-1 text-xs text-muted">
        الدروس التي تحتاج مراجعتها، حسب عدد الأسئلة الخاطئة أو غير المجابة:
      </p>
      <ul className="mt-3 space-y-2">
        {rows.map(([code, count]) => (
          <li
            key={code}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2 text-sm"
          >
            <span className="font-bold text-navy">
              {code} — {LESSON_TITLE.get(code) ?? "درس"}
            </span>
            <span className="flex items-center gap-2 text-xs">
              <span className="rounded-full bg-white px-2 py-0.5 font-bold text-amber-800">
                {count} سؤالًا للمراجعة
              </span>
              <Link href={`/lessons/${code}`} className="font-bold text-navy-3 hover:underline">
                راجع الدرس ←
              </Link>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function QuestionCard({
  q,
  index,
  value,
  onChange,
  review = false,
}: {
  q: ExamQuestion;
  index: number;
  value: number | boolean | undefined;
  onChange?: (v: number | boolean) => void;
  review?: boolean;
}) {
  const answered = value !== undefined;
  const isCorrect = answered && value === q.answer;
  const letters = ["أ", "ب", "ج", "د", "هـ"];

  return (
    <div className="card p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <p className="font-semibold leading-8 text-ink">
          <span className="me-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-cream text-xs font-bold text-navy">
            {index + 1}
          </span>
          {q.type === "mcq" ? q.stem : q.text}
        </p>
        <span className="rounded-full bg-cream px-2 py-0.5 text-[11px] font-bold text-muted">
          {q.type === "mcq" ? "اختيار من متعدد" : "صح أم خطأ"} · درس {q.code}
        </span>
      </div>

      {q.type === "mcq" ? (
        <div className="grid gap-2">
          {q.options.map((opt, oi) => {
            const picked = value === oi;
            const right = oi === q.answer;
            let cls = "border-line bg-white text-ink hover:border-gold hover:bg-cream";
            if (review) {
              if (right) cls = "border-emerald-400 bg-emerald-50 text-emerald-900";
              else if (picked) cls = "border-red-300 bg-red-50 text-red-800";
              else cls = "border-line bg-white text-muted";
            } else if (picked) {
              cls = "border-navy bg-cream font-bold text-navy";
            }
            return (
              <button
                key={oi}
                type="button"
                disabled={review}
                onClick={() => onChange?.(oi)}
                className={
                  "flex items-start gap-2 rounded-xl border px-3 py-2 text-start text-sm leading-7 transition " +
                  cls
                }
              >
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[11px] font-bold">
                  {letters[oi] ?? oi + 1}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex gap-2">
          {[true, false].map((v) => {
            const picked = value === v;
            const right = v === q.answer;
            let cls = "border-line bg-white text-ink hover:border-gold hover:bg-cream";
            if (review) {
              if (right) cls = "border-emerald-400 bg-emerald-50 text-emerald-900";
              else if (picked) cls = "border-red-300 bg-red-50 text-red-800";
              else cls = "border-line bg-white text-muted";
            } else if (picked) {
              cls = "border-navy bg-cream font-bold text-navy";
            }
            return (
              <button
                key={String(v)}
                type="button"
                disabled={review}
                onClick={() => onChange?.(v)}
                className={"min-w-24 rounded-xl border px-4 py-2 text-sm font-bold transition " + cls}
              >
                {v ? "صح" : "خطأ"}
              </button>
            );
          })}
        </div>
      )}

      {review ? (
        <div
          className={
            "mt-3 rounded-xl border p-3 text-sm leading-7 " +
            (isCorrect
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-amber-200 bg-amber-50 text-amber-900")
          }
        >
          <span className="font-bold">
            {isCorrect
              ? "✓ إجابة صحيحة. "
              : q.type === "mcq"
                ? `✗ إجابتك غير صحيحة. الصواب: ${q.options[q.answer] ?? "—"}. `
                : `✗ إجابتك غير صحيحة. الصواب: ${q.answer ? "صح" : "خطأ"}. `}
          </span>
          {q.type === "mcq" ? q.explain : q.correction}
        </div>
      ) : null}
    </div>
  );
}
