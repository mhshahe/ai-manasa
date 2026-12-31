"use client";

import { FormEvent, useState } from "react";
import { useMutation } from "convex/react";
import type { Id } from "../../../convex/_generated/dataModel";
import { api } from "../../../convex/_generated/api";
import { durationLabel, formatEGP } from "@/lib/format";
import { LessonPicker } from "./lesson-picker";
import { saveErrorText, type PlanRow } from "./types";

type Draft = {
  id: string | null;
  title: string;
  description: string;
  price: string;
  durationDays: string;
  lessonSlugs: string[];
  quizSlugs: string[];
  active: boolean;
};

const EMPTY: Draft = {
  id: null,
  title: "",
  description: "",
  price: "",
  durationDays: "30",
  lessonSlugs: [],
  quizSlugs: [],
  active: true,
};

// إدارة الباقات: إنشاء باقة (اسم + سعر + مدة + دروس + اختبارات) أو تعديلها أو حذفها.
export function PlansPanel({ plans }: { plans: PlanRow[] }) {
  const savePlan = useMutation(api.billing.savePlan);
  const deletePlan = useMutation(api.billing.deletePlan);

  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const openNew = () => {
    setMsg(null);
    setDraft({ ...EMPTY, lessonSlugs: [], quizSlugs: [] });
  };

  const openEdit = (p: PlanRow) => {
    setMsg(null);
    setDraft({
      id: p._id,
      title: p.title,
      description: p.description,
      price: String(p.price),
      durationDays: String(p.durationDays),
      lessonSlugs: p.lessonSlugs,
      quizSlugs: p.quizSlugs,
      active: p.active,
    });
  };

  const patch = (p: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...p } : d));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setMsg(null);
    setSaving(true);
    try {
      const res: { ok: boolean; error?: string } = await savePlan({
        id: draft.id ? (draft.id as Id<"plans">) : undefined,
        title: draft.title,
        description: draft.description || undefined,
        price: Number(draft.price),
        durationDays: Number(draft.durationDays),
        lessonSlugs: draft.lessonSlugs,
        quizSlugs: draft.quizSlugs,
        active: draft.active,
      });
      if (res.ok) {
        setMsg({ ok: true, text: draft.id ? "تم تعديل الباقة." : "تم إنشاء الباقة." });
        setDraft(null);
      } else {
        setMsg({ ok: false, text: saveErrorText(res.error ?? "") });
      }
    } catch {
      setMsg({ ok: false, text: "تعذّر الاتصال بالخادم. حاول مرة أخرى." });
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (p: PlanRow) => {
    setMsg(null);
    if (!window.confirm(`حذف الباقة «${p.title}»؟ الاشتراكات الممنوحة سابقًا لن تتأثر.`)) return;
    try {
      const res: { ok: boolean; error?: string } = await deletePlan({
        id: p._id as Id<"plans">,
      });
      setMsg(
        res.ok
          ? { ok: true, text: "تم حذف الباقة." }
          : { ok: false, text: saveErrorText(res.error ?? "") },
      );
    } catch {
      setMsg({ ok: false, text: "تعذّر الاتصال بالخادم. حاول مرة أخرى." });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">
          الباقات المنشورة تظهر للطلاب في صفحة «الاشتراكات». الباقة غير المنشورة تبقى للاستخدام
          الداخلي في منح الاشتراكات.
        </p>
        {!draft ? (
          <button
            type="button"
            onClick={openNew}
            className="rounded-xl bg-navy px-4 py-2 text-sm font-extrabold text-white hover:bg-navy-2"
          >
            + باقة جديدة
          </button>
        ) : null}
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

      {draft ? (
        <form onSubmit={onSubmit} className="card space-y-4 p-4 sm:p-5">
          <h3 className="text-base font-extrabold text-navy">
            {draft.id ? "تعديل الباقة" : "باقة جديدة"}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-1 block font-bold text-navy">اسم الباقة</span>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => patch({ title: e.target.value })}
                placeholder="مثال: باقة شهر — الوحدة الأولى"
                className="field"
                disabled={saving}
                required
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm">
                <span className="mb-1 block font-bold text-navy">السعر (ج.م)</span>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  dir="ltr"
                  value={draft.price}
                  onChange={(e) => patch({ price: e.target.value })}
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
                  value={draft.durationDays}
                  onChange={(e) => patch({ durationDays: e.target.value })}
                  className="field text-left"
                  disabled={saving}
                  required
                />
              </label>
            </div>
          </div>
          <label className="block text-sm">
            <span className="mb-1 block font-bold text-navy">وصف قصير (اختياري)</span>
            <textarea
              value={draft.description}
              onChange={(e) => patch({ description: e.target.value })}
              rows={2}
              maxLength={400}
              className="w-full rounded-xl border border-line bg-white px-3 py-2 leading-7"
              disabled={saving}
            />
          </label>
          <div className="grid gap-4 lg:grid-cols-2">
            <LessonPicker
              label="الدروس المشمولة"
              value={draft.lessonSlugs}
              onChange={(lessonSlugs) => patch({ lessonSlugs })}
              disabled={saving}
            />
            <LessonPicker
              label="الاختبارات المشمولة"
              hint="«اختبر نفسك» لكل درس محدد."
              value={draft.quizSlugs}
              onChange={(quizSlugs) => patch({ quizSlugs })}
              disabled={saving}
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={draft.active}
              onChange={(e) => patch({ active: e.target.checked })}
              className="h-4 w-4 accent-[#0a1d37]"
              disabled={saving}
            />
            <span>منشورة للطلاب في صفحة الأسعار</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-navy px-5 py-2.5 text-sm font-extrabold text-white hover:bg-navy-2 disabled:opacity-60"
            >
              {saving ? "جارٍ الحفظ…" : "حفظ الباقة"}
            </button>
            <button
              type="button"
              onClick={() => setDraft(null)}
              disabled={saving}
              className="rounded-xl border border-line bg-white px-5 py-2.5 text-sm font-bold text-muted hover:bg-cream"
            >
              إلغاء
            </button>
          </div>
        </form>
      ) : null}

      {plans.length === 0 && !draft ? (
        <div className="card p-8 text-center text-sm text-muted">
          لا توجد باقات بعد. اضغط «باقة جديدة» لإنشاء أول باقة.
        </div>
      ) : (
        <div className="overflow-x-auto card">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-muted">
              <tr>
                <th className="px-3 py-2 text-right">الباقة</th>
                <th className="px-3 py-2 text-right">السعر</th>
                <th className="px-3 py-2 text-right">المدة</th>
                <th className="px-3 py-2 text-right">المحتوى</th>
                <th className="px-3 py-2 text-right">الحالة</th>
                <th className="px-3 py-2 text-right">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {plans.map((p) => (
                <tr key={p._id} className="border-t align-top">
                  <td className="px-3 py-2">
                    <div className="font-bold text-navy">{p.title}</div>
                    {p.description ? (
                      <div className="mt-0.5 text-xs leading-6 text-muted">{p.description}</div>
                    ) : null}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 font-bold">{formatEGP(p.price)}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-xs">
                    {durationLabel(p.durationDays)}
                  </td>
                  <td className="px-3 py-2 text-xs leading-6">
                    <div>{p.lessonSlugs.length} درسًا</div>
                    <div>{p.quizSlugs.length} اختبارًا</div>
                  </td>
                  <td className="px-3 py-2 text-xs">
                    {p.active ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">
                        منشورة
                      </span>
                    ) : (
                      <span className="rounded-full bg-cream px-2 py-0.5 font-bold text-muted">
                        غير منشورة
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <div className="flex gap-3 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="text-navy-3 hover:underline"
                      >
                        تعديل
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(p)}
                        className="text-red-700 hover:underline"
                      >
                        حذف
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
