"use client";

import { FormEvent, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { UNITS } from "@/lib/content";
import { saveErrorText } from "./types";

const MAX_BYTES = 2 * 1024 * 1024;
const KIND_LABEL: Record<string, string> = {
  explanation: "شرح إضافي",
  quiz: "اختبار إضافي",
};

type Row = {
  _id: string;
  lessonSlug: string;
  kind: "explanation" | "quiz";
  title: string;
  order: number;
  active: boolean;
  url: string | null;
};

// إدارة المحتوى الإضافي (HTML): رفع ملف شرح أو اختبار وربطه بدرس.
export function EmbedsPanel() {
  const rows = useQuery(api.embeds.adminList);
  const generateUploadUrl = useMutation(api.embeds.generateUploadUrl);
  const createEmbed = useMutation(api.embeds.createEmbed);
  const updateEmbed = useMutation(api.embeds.updateEmbed);
  const deleteEmbed = useMutation(api.embeds.deleteEmbed);

  const [lessonSlug, setLessonSlug] = useState("");
  const [kind, setKind] = useState<"explanation" | "quiz">("explanation");
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!lessonSlug) {
      setMsg({ ok: false, text: "اختر درسًا أولًا." });
      return;
    }
    if (!file) {
      setMsg({ ok: false, text: "اختر ملف HTML." });
      return;
    }
    if (file.size > MAX_BYTES) {
      setMsg({ ok: false, text: "حجم الملف أكبر من 2 ميجابايت." });
      return;
    }
    setSaving(true);
    try {
      const uploadUrl: string = await generateUploadUrl();
      const res = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type || "text/html" },
        body: file,
      });
      if (!res.ok) throw new Error("upload");
      const { storageId } = (await res.json()) as { storageId?: string };
      if (!storageId) throw new Error("upload");
      const out: { ok: boolean; error?: string } = await createEmbed({
        lessonSlug,
        kind,
        title,
        fileId: storageId as never,
      });
      if (out.ok) {
        setMsg({ ok: true, text: "تم رفع الملف وربطه بالدرس." });
        setTitle("");
        setFile(null);
        setFileKey((k) => k + 1);
      } else {
        setMsg({ ok: false, text: saveErrorText(out.error ?? "") });
      }
    } catch {
      setMsg({ ok: false, text: "تعذّر رفع الملف. حاول مرة أخرى." });
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (r: Row) => {
    setMsg(null);
    try {
      const out: { ok: boolean; error?: string } = await updateEmbed({
        id: r._id as never,
        title: r.title,
        active: !r.active,
      });
      if (!out.ok) setMsg({ ok: false, text: saveErrorText(out.error ?? "") });
    } catch {
      setMsg({ ok: false, text: "تعذّر الاتصال بالخادم. حاول مرة أخرى." });
    }
  };

  const onDelete = async (r: Row) => {
    setMsg(null);
    if (!window.confirm(`حذف «${r.title}» نهائيًا؟`)) return;
    try {
      const out: { ok: boolean; error?: string } = await deleteEmbed({ id: r._id as never });
      setMsg(
        out.ok
          ? { ok: true, text: "تم حذف الملف." }
          : { ok: false, text: saveErrorText(out.error ?? "") },
      );
    } catch {
      setMsg({ ok: false, text: "تعذّر الاتصال بالخادم. حاول مرة أخرى." });
    }
  };

  return (
    <div className="space-y-5">
      <p className="text-sm leading-7 text-muted">
        ارفع ملف HTML يحتوي شرحًا إضافيًا أو اختبارًا إضافيًا. يظهر للطلاب في تاب مستقل داخل صفحة
        الدرس، ويُعرض داخل إطار آمن. اجعل الملف مكتفيًا بذاته (CSS/JS/صور مضمّنة أو بروابط كاملة).
        الحد الأقصى 2 ميجابايت. الاختبار الإضافي للتدريب فقط ولا يُسجَّل في تقدم الطالب.
      </p>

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

      <form onSubmit={onSubmit} className="card space-y-4 p-4 sm:p-5">
        <h3 className="text-base font-extrabold text-navy">رفع ملف HTML جديد</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1 block font-bold text-navy">الدرس</span>
            <select
              value={lessonSlug}
              onChange={(e) => setLessonSlug(e.target.value)}
              className="field"
              disabled={saving}
              required
            >
              <option value="">اختر الدرس…</option>
              {UNITS.map((u) => (
                <optgroup key={u.unit} label={`الوحدة ${u.unit}: ${u.titleAr}`}>
                  {u.lessons.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.code} — {l.titleAr}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-bold text-navy">النوع</span>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as "explanation" | "quiz")}
              className="field"
              disabled={saving}
            >
              <option value="explanation">شرح إضافي</option>
              <option value="quiz">اختبار إضافي (تدريب فقط)</option>
            </select>
          </label>
        </div>
        <label className="block text-sm">
          <span className="mb-1 block font-bold text-navy">عنوان يظهر للطالب</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثال: تدريبات إضافية على المتغيرات"
            className="field"
            maxLength={80}
            disabled={saving}
            required
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-bold text-navy">ملف HTML (حتى 2 ميجابايت)</span>
          <input
            key={fileKey}
            type="file"
            accept=".html,.htm,text/html"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="block w-full rounded-xl border border-line bg-white px-3 py-2 text-sm"
            disabled={saving}
            required
          />
        </label>
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-navy px-5 py-2.5 text-sm font-extrabold text-white hover:bg-navy-2 disabled:opacity-60"
        >
          {saving ? "جارٍ الرفع…" : "رفع وربط بالدرس"}
        </button>
      </form>

      {rows === undefined ? (
        <p className="text-sm text-muted">جارٍ تحميل الملفات…</p>
      ) : rows.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted">لا توجد ملفات إضافية بعد.</div>
      ) : (
        <div className="overflow-x-auto card">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-muted">
              <tr>
                <th className="px-3 py-2 text-right">الدرس</th>
                <th className="px-3 py-2 text-right">النوع</th>
                <th className="px-3 py-2 text-right">العنوان</th>
                <th className="px-3 py-2 text-right">الحالة</th>
                <th className="px-3 py-2 text-right">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {(rows as Row[]).map((r) => (
                <tr key={r._id} className="border-t align-top">
                  <td className="whitespace-nowrap px-3 py-2 font-bold text-navy">
                    {r.lessonSlug}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-xs">
                    {KIND_LABEL[r.kind] ?? r.kind}
                  </td>
                  <td className="px-3 py-2">
                    <div className="font-bold text-navy">{r.title}</div>
                    {r.url ? (
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-navy-3 hover:underline"
                      >
                        معاينة
                      </a>
                    ) : null}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-xs">
                    {r.active ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">
                        ظاهر
                      </span>
                    ) : (
                      <span className="rounded-full bg-cream px-2 py-0.5 font-bold text-muted">
                        مخفي
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <div className="flex gap-3 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => void toggleActive(r)}
                        className="text-navy-3 hover:underline"
                      >
                        {r.active ? "إخفاء" : "إظهار"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDelete(r)}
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
