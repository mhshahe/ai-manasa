"use client";

import { FormEvent, useMemo, useState } from "react";
import { useMutation } from "convex/react";
import type { Id } from "../../../convex/_generated/dataModel";
import { api } from "../../../convex/_generated/api";
import { daysLeft, durationLabel, formatDateAr, formatEGP } from "@/lib/format";
import { downloadCsv } from "@/lib/csv";
import { LessonPicker } from "./lesson-picker";
import {
  PAYMENT_METHODS,
  saveErrorText,
  type Overview,
  type PlanRow,
  type StudentOption,
} from "./types";

type Msg = { ok: boolean; text: string } | null;

// الاشتراكات المالية: إحصائيات + منح اشتراك/تجديد + جدول الاشتراكات.
export function SubscriptionsPanel({ overview }: { overview: Overview }) {
  const extendSubscription = useMutation(api.billing.extendSubscription);
  const cancelSubscription = useMutation(api.billing.cancelSubscription);
  const deleteSubscription = useMutation(api.billing.deleteSubscription);

  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [now] = useState(() => Date.now());
  const monthStart = useMemo(() => {
    const d = new Date(now);
    d.setDate(1);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, [now]);

  const subs = overview.subscriptions;
  const activeCount = subs.filter((s) => s.expiresAt > now).length;
  const expiringSoon = subs.filter(
    (s) => s.expiresAt > now && s.expiresAt - now <= 7 * 86_400_000,
  ).length;
  const totalRevenue = subs.reduce((a, s) => a + s.price, 0);
  const monthRevenue = subs
    .filter((s) => s.createdAt >= monthStart)
    .reduce((a, s) => a + s.price, 0);
  const students = overview.students.filter((s) => s.role === "student");

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "expired">("all");
  const q = query.trim().toLowerCase();
  const filteredSubs = subs.filter((s) => {
    if (statusFilter === "active" && s.expiresAt <= now) return false;
    if (statusFilter === "expired" && s.expiresAt > now) return false;
    if (!q) return true;
    return [s.student.name ?? "", s.student.username ?? "", s.student.phone ?? "", s.title]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  const exportCsv = () => {
    downloadCsv(
      "subscriptions.csv",
      [
        "الطالب",
        "التليفون",
        "الاشتراك",
        "المبلغ",
        "المدة (أيام)",
        "طريقة الدفع",
        "من",
        "إلى",
        "ملاحظة",
      ],
      filteredSubs.map((s) => [
        s.student.name ?? "",
        s.student.phone ?? s.student.username ?? "",
        s.title,
        s.price,
        s.durationDays,
        s.paymentMethod,
        formatDateAr(s.startsAt),
        formatDateAr(s.expiresAt),
        s.note,
      ]),
    );
  };

  const run = async (
    id: string,
    fn: () => Promise<{ ok: boolean; error?: string }>,
    okText: string,
  ) => {
    setMsg(null);
    setBusyId(id);
    try {
      const res = await fn();
      setMsg(
        res.ok
          ? { ok: true, text: okText }
          : { ok: false, text: saveErrorText(res.error ?? "") },
      );
    } catch {
      setMsg({ ok: false, text: "تعذّر الاتصال بالخادم. حاول مرة أخرى." });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card p-4">
          <div className="text-xl font-extrabold text-navy">{formatEGP(totalRevenue)}</div>
          <div className="text-xs text-muted">إجمالي الإيرادات</div>
        </div>
        <div className="card p-4">
          <div className="text-xl font-extrabold text-navy">{formatEGP(monthRevenue)}</div>
          <div className="text-xs text-muted">مبيعات هذا الشهر</div>
        </div>
        <div className="card p-4">
          <div className="text-xl font-extrabold text-navy">{activeCount}</div>
          <div className="text-xs text-muted">اشتراكات نشطة</div>
        </div>
        <div className="card p-4">
          <div className="text-xl font-extrabold text-amber-700">{expiringSoon}</div>
          <div className="text-xs text-muted">تنتهي خلال 7 أيام</div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">
          امنح الطالب اشتراكًا: حدد الباقة أو الدرس والمدة والمبلغ، فيُفتح له المحتوى فورًا حتى
          نهاية المدة.
        </p>
        <button
          type="button"
          onClick={() => {
            setMsg(null);
            setShowForm((v) => !v);
          }}
          className="rounded-xl bg-navy px-4 py-2 text-sm font-extrabold text-white hover:bg-navy-2"
        >
          {showForm ? "إخفاء النموذج" : "+ منح اشتراك / تجديد"}
        </button>
      </div>

      {msg ? (
        <p
          role="status"
          className={
            "rounded-xl border p-3 text-sm " +
            (msg.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-800")
          }
        >
          {msg.text}
        </p>
      ) : null}

      {showForm ? (
        <GrantForm
          students={students}
          plans={overview.plans}
          onSaved={(text) => {
            setShowForm(false);
            setMsg({ ok: true, text });
          }}
        />
      ) : null}

      {subs.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث بالطالب أو التليفون أو الباقة…"
              className="field w-60 max-w-full"
              aria-label="بحث في الاشتراكات"
            />
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | "active" | "expired")
              }
              className="field w-36"
              aria-label="تصفية حسب الحالة"
            >
              <option value="all">كل الحالات</option>
              <option value="active">النشطة</option>
              <option value="expired">المنتهية</option>
            </select>
            <span className="text-xs text-muted">
              {filteredSubs.length} من {subs.length}
            </span>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            className="rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-bold text-navy hover:bg-cream"
          >
            تصدير CSV (Excel)
          </button>
        </div>
      ) : null}

      {subs.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted">
          لا توجد اشتراكات بعد. اضغط «منح اشتراك» لتفعيل أول اشتراك لطالب.
        </div>
      ) : (
        <div className="overflow-x-auto card">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-muted">
              <tr>
                <th className="px-3 py-2 text-right">الطالب</th>
                <th className="px-3 py-2 text-right">الاشتراك</th>
                <th className="px-3 py-2 text-right">المبلغ</th>
                <th className="px-3 py-2 text-right">الفترة</th>
                <th className="px-3 py-2 text-right">الحالة</th>
                <th className="px-3 py-2 text-right">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filteredSubs.map((s) => {
                const active = s.expiresAt > now;
                const busy = busyId === s._id;
                return (
                  <tr key={s._id} className="border-t align-top">
                    <td className="px-3 py-2">
                      <div className="font-bold text-navy">{s.student.name ?? "—"}</div>
                      <div className="text-xs text-muted" dir="ltr">
                        {s.student.phone ?? s.student.username ?? ""}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-semibold">{s.title}</div>
                      <div className="mt-0.5 text-xs leading-6 text-muted">
                        {s.lessonSlugs.length} درس · {s.quizSlugs.length} اختبار
                        {s.paymentMethod ? ` · ${s.paymentMethod}` : ""}
                      </div>
                      {s.note ? (
                        <div className="mt-0.5 text-xs leading-6 text-muted">{s.note}</div>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 font-bold">{formatEGP(s.price)}</td>
                    <td className="px-3 py-2 text-xs leading-6">
                      <div>من {formatDateAr(s.startsAt)}</div>
                      <div>إلى {formatDateAr(s.expiresAt)}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-xs">
                      {active ? (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">
                          نشط · متبقٍ {daysLeft(s.expiresAt)} يوم
                        </span>
                      ) : (
                        <span className="rounded-full bg-cream px-2 py-0.5 font-bold text-muted">
                          منتهي
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            run(
                              s._id,
                              () =>
                                extendSubscription({
                                  id: s._id as Id<"subscriptions">,
                                  days: 7,
                                }),
                              "تم تمديد الاشتراك 7 أيام.",
                            )
                          }
                          className="text-navy-3 hover:underline disabled:opacity-40"
                        >
                          +7 أيام
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            run(
                              s._id,
                              () =>
                                extendSubscription({
                                  id: s._id as Id<"subscriptions">,
                                  days: 30,
                                }),
                              "تم تمديد الاشتراك 30 يومًا.",
                            )
                          }
                          className="text-navy-3 hover:underline disabled:opacity-40"
                        >
                          +30 يومًا
                        </button>
                        {active ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              if (!window.confirm("إنهاء الاشتراك الآن لهذا الطالب؟")) return;
                              run(
                                s._id,
                                () =>
                                  cancelSubscription({
                                    id: s._id as Id<"subscriptions">,
                                  }),
                                "تم إنهاء الاشتراك.",
                              );
                            }}
                            className="text-amber-700 hover:underline disabled:opacity-40"
                          >
                            إنهاء
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            if (!window.confirm("حذف سجل هذا الاشتراك نهائيًا؟")) return;
                            run(
                              s._id,
                              () =>
                                deleteSubscription({
                                  id: s._id as Id<"subscriptions">,
                                }),
                              "تم حذف السجل.",
                            );
                          }}
                          className="text-red-700 hover:underline disabled:opacity-40"
                        >
                          حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filteredSubs.length === 0 ? (
            <p className="border-t p-6 text-center text-sm text-muted">
              لا توجد اشتراكات مطابقة للبحث.
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}

function GrantForm({
  students,
  plans,
  onSaved,
}: {
  students: StudentOption[];
  plans: PlanRow[];
  onSaved: (text: string) => void;
}) {
  const grantSubscription = useMutation(api.billing.grantSubscription);

  const [studentId, setStudentId] = useState("");
  const [planId, setPlanId] = useState("");
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [durationDays, setDurationDays] = useState("30");
  const [lessonSlugs, setLessonSlugs] = useState<string[]>([]);
  const [quizSlugs, setQuizSlugs] = useState<string[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<string>("نقدي");
  const [note, setNote] = useState("");
  const [startAfterCurrent, setStartAfterCurrent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  const applyPlan = (id: string) => {
    setPlanId(id);
    const p = plans.find((x) => x._id === id);
    if (!p) return;
    setTitle(p.title);
    setPrice(String(p.price));
    setDurationDays(String(p.durationDays));
    setLessonSlugs(p.lessonSlugs);
    setQuizSlugs(p.quizSlugs);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!studentId) {
      setMsg({ ok: false, text: "اختر الطالب أولًا." });
      return;
    }
    setSaving(true);
    try {
      const res: { ok: boolean; error?: string } = await grantSubscription({
        userId: studentId as Id<"users">,
        planId: planId ? (planId as Id<"plans">) : undefined,
        title,
        price: Number(price),
        durationDays: Number(durationDays),
        lessonSlugs,
        quizSlugs,
        paymentMethod,
        note: note || undefined,
        startAfterCurrent,
      });
      if (res.ok) {
        onSaved(`تم منح الاشتراك «${title.trim()}» للطالب بنجاح.`);
      } else {
        setMsg({ ok: false, text: saveErrorText(res.error ?? "") });
      }
    } catch {
      setMsg({ ok: false, text: "تعذّر الاتصال بالخادم. حاول مرة أخرى." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-4 sm:p-5">
      <h3 className="text-base font-extrabold text-navy">منح اشتراك لطالب</h3>

      {students.length === 0 ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          لا يوجد طلاب مسجَّلون بعد. أنشئ حساب الطالب أولًا ثم عُد إلى هنا.
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block text-sm">
          <span className="mb-1 block font-bold text-navy">الطالب</span>
          <select
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="field"
            disabled={saving}
            required
          >
            <option value="">— اختر الطالب —</option>
            {students.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name ?? "بلا اسم"}
                {s.phone ? ` — ${s.phone}` : s.username ? ` — @${s.username}` : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-bold text-navy">باقة جاهزة (اختياري)</span>
          <select
            value={planId}
            onChange={(e) => applyPlan(e.target.value)}
            className="field"
            disabled={saving}
          >
            <option value="">— إدخال مخصص —</option>
            {plans.map((p) => (
              <option key={p._id} value={p._id}>
                {p.title} ({formatEGP(p.price)} · {durationLabel(p.durationDays)})
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-bold text-navy">اسم الاشتراك</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثال: باقة شهر — الوحدة الأولى"
            className="field"
            disabled={saving}
            required
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-bold text-navy">المبلغ المدفوع (ج.م)</span>
          <input
            type="number"
            min={0}
            step="0.5"
            dir="ltr"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="150"
            className="field text-left"
            disabled={saving}
            required
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-bold text-navy">المدة (أيام)</span>
          <input
            type="number"
            min={1}
            max={3650}
            step={1}
            dir="ltr"
            value={durationDays}
            onChange={(e) => setDurationDays(e.target.value)}
            className="field text-left"
            disabled={saving}
            required
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-bold text-navy">طريقة الدفع</span>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="field"
            disabled={saving}
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="block text-sm">
        <span className="mb-1 block font-bold text-navy">ملاحظة (اختياري)</span>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={300}
          placeholder="مثال: دفع فودافون كاش — رقم العملية…"
          className="field"
          disabled={saving}
        />
      </label>

      <div className="grid gap-4 lg:grid-cols-2">
        <LessonPicker
          label="الدروس التي تُفتح للطالب"
          value={lessonSlugs}
          onChange={setLessonSlugs}
          disabled={saving}
        />
        <LessonPicker
          label="الاختبارات التي تُفتح للطالب"
          hint="«اختبر نفسك» لكل درس محدد."
          value={quizSlugs}
          onChange={setQuizSlugs}
          disabled={saving}
        />
      </div>

      <label className="flex cursor-pointer items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={startAfterCurrent}
          onChange={(e) => setStartAfterCurrent(e.target.checked)}
          className="mt-1.5 h-4 w-4 accent-[#0a1d37]"
          disabled={saving}
        />
        <span>
          تجديد: ابدأ المدة الجديدة من تاريخ انتهاء الاشتراك الحالي
          <span className="block text-xs text-muted">
            اتركه بدون تحديد ليبدأ الاشتراك من الآن.
          </span>
        </span>
      </label>

      {msg ? (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          {msg.text}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={saving || students.length === 0}
        className="rounded-xl bg-navy px-5 py-2.5 text-sm font-extrabold text-white hover:bg-navy-2 disabled:opacity-60"
      >
        {saving ? "جارٍ الحفظ…" : "منح الاشتراك"}
      </button>
    </form>
  );
}
