"use client";

import { FormEvent, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { LessonPicker } from "./lesson-picker";
import { saveErrorText, type SettingsRow } from "./types";

// إعدادات النظام المالي: تشغيل/إيقاف الدفع + الدروس والاختبارات المجانية + نص الاشتراك.
export function SettingsPanel({ settings }: { settings: SettingsRow }) {
  const updateSettings = useMutation(api.billing.updateSettings);
  const [paywallEnabled, setPaywallEnabled] = useState(settings.paywallEnabled);
  const [freeLessonSlugs, setFreeLessonSlugs] = useState<string[]>(settings.freeLessonSlugs);
  const [freeQuizSlugs, setFreeQuizSlugs] = useState<string[]>(settings.freeQuizSlugs);
  const [subscribeNote, setSubscribeNote] = useState(settings.subscribeNote);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setSaving(true);
    try {
      const res: { ok: boolean; error?: string } = await updateSettings({
        paywallEnabled,
        freeLessonSlugs,
        freeQuizSlugs,
        subscribeNote,
      });
      setMsg(
        res.ok
          ? { ok: true, text: "تم حفظ الإعدادات." }
          : { ok: false, text: saveErrorText(res.error ?? "") },
      );
    } catch {
      setMsg({ ok: false, text: "تعذّر الاتصال بالخادم. حاول مرة أخرى." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div
        className={
          "rounded-2xl border p-4 text-sm leading-7 " +
          (paywallEnabled
            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
            : "border-amber-200 bg-amber-50 text-amber-900")
        }
      >
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={paywallEnabled}
            onChange={(e) => setPaywallEnabled(e.target.checked)}
            className="mt-1.5 h-4 w-4 accent-[#0a1d37]"
          />
          <span>
            <span className="block font-extrabold">تشغيل النظام المدفوع</span>
            <span className="block text-xs">
              عند التشغيل: تفتح الدروس والاختبارات المجانية فقط للجميع، وما عداها يحتاج اشتراكًا
              نشطًا للطالب. عند الإيقاف: كل المحتوى مفتوح للجميع.
            </span>
          </span>
        </label>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <LessonPicker
          label="دروس مجانية للجميع"
          hint="تُفتح لأي زائر بدون اشتراك (مثل درس تجريبي)."
          value={freeLessonSlugs}
          onChange={setFreeLessonSlugs}
          disabled={saving}
        />
        <LessonPicker
          label="اختبارات مجانية للتدريب"
          hint="«اختبر نفسك» لهذه الدروس يُفتح مجانًا حتى لو كان الدرس مدفوعًا."
          value={freeQuizSlugs}
          onChange={setFreeQuizSlugs}
          disabled={saving}
        />
      </div>

      <label className="block text-sm">
        <span className="mb-1.5 block font-bold text-navy">
          رسالة تظهر في صفحة الأسعار (اختياري)
        </span>
        <textarea
          value={subscribeNote}
          onChange={(e) => setSubscribeNote(e.target.value)}
          rows={4}
          maxLength={600}
          placeholder="مثال: الاشتراك يشمل متابعة أسبوعية، أو: الدفع عبر فودافون كاش على الرقم…"
          className="w-full rounded-xl border border-line bg-white px-3 py-2 leading-7"
          disabled={saving}
        />
      </label>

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

      <button
        type="submit"
        disabled={saving}
        className="rounded-xl bg-navy px-5 py-2.5 text-sm font-extrabold text-white hover:bg-navy-2 disabled:opacity-60"
      >
        {saving ? "جارٍ الحفظ…" : "حفظ الإعدادات"}
      </button>
    </form>
  );
}
