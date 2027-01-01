"use client";

import Link from "next/link";
import { FormEvent, useRef, useState } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import type { Id } from "../../../convex/_generated/dataModel";
import { api } from "../../../convex/_generated/api";
import { CONVEX_CONFIGURED } from "@/lib/convex-ready";
import { SetupNotice } from "@/components/setup-notice";
import { UNITS } from "@/lib/content";
import { SITE } from "@/lib/site";
import { durationLabel, formatDateAr, formatEGP } from "@/lib/format";

const LESSON_TITLE = new Map<string, string>(
  UNITS.flatMap((u) => u.lessons.map((l) => [l.code, l.titleAr] as const)),
);

const PAYMENT_METHODS = ["فودافون كاش", "إنستاباي", "تحويل بنكي", "نقدي", "أخرى"];

export default function PricingPage() {
  if (!CONVEX_CONFIGURED) return <SetupNotice />;
  return <PricingView />;
}

type PlanView = {
  _id: string;
  title: string;
  description: string;
  price: number;
  durationDays: number;
  lessonSlugs: string[];
  quizSlugs: string[];
};

function PricingView() {
  const data = useQuery(api.billing.getPricing);
  const { isAuthenticated } = useConvexAuth();
  const myRequests = useQuery(api.requests.myRequests, isAuthenticated ? {} : "skip");
  const [openPlan, setOpenPlan] = useState<string | null>(null);
  const [sentMsg, setSentMsg] = useState<string | null>(null);
  const t = SITE.teacher;

  const requests = myRequests ?? [];
  const pendingPlanIds = new Set(
    requests.filter((r) => r.status === "pending" && r.planId).map((r) => r.planId as string),
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <section className="relative mb-10 overflow-hidden rounded-3xl hero-bg px-6 py-10 text-white sm:px-10">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative">
          <span className="text-xs font-extrabold text-gold-2">الاشتراكات والأسعار</span>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">اختر الباقة المناسبة لك</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-200">
            كل باقة تحدد المدة والمبلغ والدروس والاختبارات التي تُفتح لك. أدخل إلى حسابك، أرسل
            طلب الاشتراك مع صورة إثبات الدفع، وبعد موافقة المهندس تُفتح الدروس مباشرة في لوحة
            الطالب.
          </p>
          <div className="mt-5 flex flex-wrap gap-2 text-xs">
            <a href="#plans" className="rounded-xl border border-white/25 px-3.5 py-2 font-bold hover:bg-white/10">
              الباقات المتاحة
            </a>
            <a href="#free" className="rounded-xl border border-white/25 px-3.5 py-2 font-bold hover:bg-white/10">
              المجاني للجميع
            </a>
            <a href="#how" className="rounded-xl border border-white/25 px-3.5 py-2 font-bold hover:bg-white/10">
              خطوات الاشتراك
            </a>
          </div>
        </div>
      </section>

      {data === undefined ? (
        <div className="card p-8 text-center text-sm text-muted">جارٍ التحميل…</div>
      ) : (
        <>
          {!data.paywallEnabled ? (
            <div className="mb-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-7 text-emerald-900">
              المحتوى مفتوح حاليًا للجميع. الباقات المعروضة أدناه للمرشدة، وسيُطلب الاشتراك
              عند تفعيل النظام المدفوع.
            </div>
          ) : null}

          {sentMsg ? (
            <p
              role="status"
              className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold leading-7 text-emerald-900"
            >
              {sentMsg}
            </p>
          ) : null}

          <section id="plans" className="mb-12 scroll-mt-24">
            <div className="mb-4 flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-gold" />
              <h2 className="text-lg font-extrabold text-navy">الباقات المتاحة</h2>
            </div>
            {data.plans.length === 0 ? (
              <div className="card p-8 text-center">
                <p className="text-sm font-semibold text-navy">لا توجد باقات منشورة حاليًا.</p>
                <p className="mt-1 text-sm text-muted">
                  تواصل مع المهندس لتحديد الباقة المناسبة لك، وسيفتح لك الدروس على حسابك.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {data.plans.map((p) => {
                  const pending = pendingPlanIds.has(p._id);
                  const open = openPlan === p._id;
                  return (
                    <article key={p._id} className="card flex flex-col overflow-hidden">
                      <div className="bg-navy px-5 py-4 text-white">
                        <h3 className="text-lg font-extrabold">{p.title}</h3>
                        <div className="mt-2 flex items-baseline gap-2">
                          <span className="text-3xl font-extrabold text-gold-2">
                            {formatEGP(p.price)}
                          </span>
                          <span className="text-xs text-slate-300">/ {durationLabel(p.durationDays)}</span>
                        </div>
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        {p.description ? (
                          <p className="text-sm leading-7 text-muted">{p.description}</p>
                        ) : null}
                        {p.lessonSlugs.length > 0 ? (
                          <div className="mt-4">
                            <div className="mb-1.5 text-xs font-extrabold text-navy">
                              دروس مشمولة ({p.lessonSlugs.length})
                            </div>
                            <ul className="space-y-1 text-xs leading-6 text-ink">
                              {p.lessonSlugs.map((code) => (
                                <li key={code} className="flex gap-1.5">
                                  <span className="font-bold text-navy-3">{code}</span>
                                  <span>{LESSON_TITLE.get(code) ?? ""}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ) : null}
                        {p.quizSlugs.length > 0 ? (
                          <div className="mt-3">
                            <div className="mb-1.5 text-xs font-extrabold text-navy">
                              اختبارات مشمولة ({p.quizSlugs.length})
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {p.quizSlugs.map((code) => (
                                <span
                                  key={code}
                                  className="rounded-lg bg-cream px-2 py-0.5 text-[11px] font-bold text-navy"
                                >
                                  اختبار {code}
                                </span>
                              ))}
                            </div>
                          </div>
                        ) : null}

                        <div className="mt-auto pt-5">
                          {pending ? (
                            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-center text-xs font-bold text-amber-900">
                              طلبك على هذه الباقة قيد المراجعة
                            </p>
                          ) : !isAuthenticated ? (
                            <Link href="/login" className="btn-gold block w-full text-center text-sm">
                              سجّل الدخول لطلب الاشتراك
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setSentMsg(null);
                                setOpenPlan(open ? null : p._id);
                              }}
                              className="btn-gold w-full text-sm"
                            >
                              {open ? "إخفاء النموذج" : "اطلب الاشتراك"}
                            </button>
                          )}
                          {open && isAuthenticated && !pending ? (
                            <RequestForm
                              plan={p}
                              onCancel={() => setOpenPlan(null)}
                              onDone={() => {
                                setOpenPlan(null);
                                setSentMsg(
                                  `تم إرسال طلب الاشتراك في «${p.title}». سيراجعه المهندس ويُفعَّل على حسابك قريبًا.`,
                                );
                              }}
                            />
                          ) : null}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {isAuthenticated && requests.length > 0 ? (
            <section id="my-requests" className="mb-12 scroll-mt-24">
              <div className="mb-4 flex items-center gap-2">
                <span className="inline-block h-2 w-2 rounded-full bg-gold" />
                <h2 className="text-lg font-extrabold text-navy">طلباتي</h2>
              </div>
              <ul className="space-y-2">
                {requests.map((r) => (
                  <li
                    key={r._id}
                    className="card flex flex-wrap items-center justify-between gap-2 p-4 text-sm"
                  >
                    <div>
                      <span className="font-bold text-navy">{r.title}</span>
                      <span className="ms-2 text-xs text-muted">
                        {formatEGP(r.price)} · {durationLabel(r.durationDays)} · أُرسل{" "}
                        {formatDateAr(r.createdAt)}
                      </span>
                      {r.status === "rejected" && r.adminNote ? (
                        <div className="mt-1 text-xs text-red-700">السبب: {r.adminNote}</div>
                      ) : null}
                    </div>
                    <span
                      className={
                        "rounded-full px-2.5 py-0.5 text-xs font-bold " +
                        (r.status === "pending"
                          ? "bg-amber-50 text-amber-800"
                          : r.status === "approved"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700")
                      }
                    >
                      {r.status === "pending"
                        ? "قيد المراجعة"
                        : r.status === "approved"
                          ? "تم القبول والتفعيل"
                          : "مرفوض"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section id="free" className="mb-12 scroll-mt-24">
            <div className="mb-4 flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-gold" />
              <h2 className="text-lg font-extrabold text-navy">مجاني للجميع</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="card p-5">
                <h3 className="text-sm font-extrabold text-navy">دروس مفتوحة مجانًا</h3>
                {data.freeLessonSlugs.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">لا توجد دروس مجانية حاليًا.</p>
                ) : (
                  <ul className="mt-3 space-y-1.5 text-sm">
                    {data.freeLessonSlugs.map((code) => (
                      <li key={code}>
                        <Link
                          href={`/lessons/${code}`}
                          className="font-semibold text-navy-3 hover:underline"
                        >
                          {code} — {LESSON_TITLE.get(code) ?? "درس"}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="card p-5">
                <h3 className="text-sm font-extrabold text-navy">اختبارات مجانية للتدريب</h3>
                {data.freeQuizSlugs.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">لا توجد اختبارات مجانية حاليًا.</p>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {data.freeQuizSlugs.map((code) => (
                      <Link
                        key={code}
                        href={`/lessons/${code}`}
                        className="rounded-lg bg-cream px-2.5 py-1 text-xs font-bold text-navy hover:bg-gold/20"
                      >
                        اختبر نفسك — {code}
                      </Link>
                    ))}
                  </div>
                )}
                <p className="mt-3 text-xs leading-6 text-muted">
                  الاختبارات المتقدمة ضمن الباقات المدفوعة.
                </p>
              </div>
            </div>
          </section>

          <section id="how" className="mb-12 scroll-mt-24">
            <div className="mb-4 flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-gold" />
              <h2 className="text-lg font-extrabold text-navy">خطوات الاشتراك</h2>
            </div>
            <ol className="grid gap-4 sm:grid-cols-4">
              {[
                { n: 1, t: "اختر الباقة", d: "حدد الباقة أو الدرس والاختبار والمدة التي تناسبك." },
                { n: 2, t: "سجّل الدخول", d: "ادخل بحسابك، أو أنشئ حساب طالب مجانيًا في دقيقة." },
                { n: 3, t: "أرسل الطلب", d: "حوّل المبلغ بالطريقة المناسبة، ثم أرسل الطلب من الزر أعلى الباقة مع صورة إثبات الدفع." },
                { n: 4, t: "يُفعَّل حسابك", d: "يعتمد المهندس الطلب ويُفتح لك المحتوى فورًا حتى نهاية المدة." },
              ].map((s) => (
                <li key={s.n} className="card p-5">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-navy text-sm font-extrabold text-gold-2">
                    {s.n}
                  </span>
                  <h3 className="mt-3 text-sm font-extrabold text-navy">{s.t}</h3>
                  <p className="mt-1 text-sm leading-7 text-muted">{s.d}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="overflow-hidden rounded-3xl bg-navy p-6 text-white sm:p-8">
            <h2 className="text-lg font-extrabold">هل لديك سؤال عن الاشتراك؟</h2>
            {data.subscribeNote ? (
              <p className="mt-2 whitespace-pre-line text-sm leading-8 text-slate-200">
                {data.subscribeNote}
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-2 text-sm">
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
            <p className="mt-4 text-xs text-slate-300">
              لديك حساب بالفعل؟{" "}
              <Link href="/student" className="font-bold text-gold-2 underline underline-offset-4">
                اذهب إلى لوحة الطالب
              </Link>
            </p>
          </section>
        </>
      )}
    </main>
  );
}

function RequestForm({
  plan,
  onDone,
  onCancel,
}: {
  plan: PlanView;
  onDone: () => void;
  onCancel: () => void;
}) {
  const generateUploadUrl = useMutation(api.requests.generateUploadUrl);
  const createRequest = useMutation(api.requests.createRequest);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [note, setNote] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // فحص كود الخصم على الخادم (إن كتبه الطالب) وحساب السعر النهائي.
  const trimmedCode = code.trim();
  const discount = useQuery(
    api.discounts.validateDiscount,
    trimmedCode.length >= 3 ? { code: trimmedCode } : "skip",
  );
  const finalPrice = discount?.ok
    ? Math.round(plan.price * (100 - discount.percent)) / 100
    : plan.price;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const file = fileRef.current?.files?.[0] ?? null;
    if (file) {
      if (!file.type.startsWith("image/")) {
        setError("أرفق صورة فقط (PNG أو JPG).");
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setError("حجم الصورة يجب أن يكون 10 ميجابايت أو أقل.");
        return;
      }
    }
    setBusy(true);
    try {
      let screenshotId: Id<"_storage"> | undefined;
      if (file) {
        const uploadUrl: string = await generateUploadUrl();
        const up = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": file.type },
          body: file,
        });
        if (!up.ok) throw new Error("upload");
        const json = (await up.json()) as { storageId?: Id<"_storage"> };
        if (!json.storageId) throw new Error("upload");
        screenshotId = json.storageId;
      }
      const res: { ok: boolean; error?: string } = await createRequest({
        planId: plan._id as Id<"plans">,
        paymentMethod,
        note: note.trim() || undefined,
        discountCode: trimmedCode || undefined,
        screenshotId,
      });
      if (res.ok) {
        onDone();
        return;
      }
      setError(requestErrorText(res.error ?? ""));
    } catch {
      setError("تعذّر إرسال الطلب. تأكد من الإنترنت وحاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      className="mt-3 space-y-3 rounded-2xl border border-line bg-cream/60 p-4 text-start"
    >
      <div className="text-xs font-extrabold text-navy">
        طلب الاشتراك في «{plan.title}» — {formatEGP(finalPrice)}
        {discount?.ok ? (
          <span className="ms-2 font-bold text-emerald-700">
            (بدل {formatEGP(plan.price)} — خصم {discount.percent}%)
          </span>
        ) : null}
      </div>
      <label className="block text-xs">
        <span className="mb-1 block font-bold text-navy">طريقة الدفع</span>
        <select
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value)}
          className="field"
          disabled={busy}
        >
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-xs">
        <span className="mb-1 block font-bold text-navy">
          صورة إثبات الدفع <span className="font-normal text-muted">(اختياري)</span>
        </span>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="block w-full text-xs text-muted file:me-2 file:rounded-lg file:border-0 file:bg-navy file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white"
          disabled={busy}
        />
      </label>
      <label className="block text-xs">
        <span className="mb-1 block font-bold text-navy">
          كود خصم <span className="font-normal text-muted">(اختياري)</span>
        </span>
        <input
          type="text"
          dir="ltr"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          maxLength={24}
          placeholder="مثال: RAMADAN20"
          className="field"
          disabled={busy}
        />
        {trimmedCode.length >= 3 && discount && !discount.ok ? (
          <span className="mt-1 block text-[11px] font-semibold text-red-700">
            {discountErrorText(discount.error)}
          </span>
        ) : trimmedCode.length >= 3 && discount?.ok ? (
          <span className="mt-1 block text-[11px] font-semibold text-emerald-700">
            ✓ تم تطبيق خصم {discount.percent}% — السعر بعد الخصم {formatEGP(finalPrice)}
          </span>
        ) : null}
      </label>
      <label className="block text-xs">
        <span className="mb-1 block font-bold text-navy">ملاحظة (اختياري)</span>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={300}
          placeholder="مثال: رقم عملية فودافون كاش…"
          className="field"
          disabled={busy}
        />
      </label>
      {error ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-2 text-xs text-red-800">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={busy}
          className="rounded-xl bg-navy px-4 py-2 text-xs font-extrabold text-white hover:bg-navy-2 disabled:opacity-60"
        >
          {busy ? "جارٍ الإرسال…" : "إرسال الطلب"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="rounded-xl border border-line bg-white px-4 py-2 text-xs font-bold text-muted hover:bg-cream"
        >
          إلغاء
        </button>
      </div>
    </form>
  );
}

function discountErrorText(code: string): string {
  switch (code) {
    case "INVALID_CODE":
      return "كود الخصم غير صحيح.";
    case "CODE_INACTIVE":
      return "كود الخصم متوقف حاليًا.";
    case "CODE_EXPIRED":
      return "انتهت صلاحية كود الخصم.";
    case "CODE_USED_UP":
      return "كود الخصم استنفد عدد مرات استخدامه.";
    default:
      return "تعذّر التحقق من الكود.";
  }
}

function requestErrorText(code: string): string {
  switch (code) {
    case "INVALID_CODE":
    case "CODE_INACTIVE":
    case "CODE_EXPIRED":
    case "CODE_USED_UP":
      return discountErrorText(code);
    case "PLAN_NOT_FOUND":
      return "هذه الباقة لم تعد متاحة. حدّث الصفحة.";
    case "TOO_MANY_PENDING":
      return "لديك طلبات قيد المراجعة بالفعل. انتظر رد المهندس.";
    case "INVALID_SCREENSHOT":
      return "صورة إثبات الدفع غير صالحة. أرفق صورة أقل من 10 ميجابايت.";
    case "INVALID_PAYMENT_METHOD":
      return "اختر طريقة دفع من القائمة.";
    case "BLOCKED":
      return "حسابك موقوف حاليًا. تواصل مع المهندس.";
    default:
      return "تعذّر إرسال الطلب. حاول مرة أخرى.";
  }
}
