"use client";

import { FormEvent, useState } from "react";
import { useMutation } from "convex/react";
import type { Id } from "../../../convex/_generated/dataModel";
import { api } from "../../../convex/_generated/api";
import { formatDateAr, nowMs } from "@/lib/format";
import { saveErrorText, type Overview } from "./types";

type Msg = { ok: boolean; text: string } | null;

// أكواد الخصم: إنشاء وتعديل وحذف الأكواد (نسبة مئوية + حد استخدام + تاريخ انتهاء).
export function DiscountsPanel({ overview }: { overview: Overview }) {
  const saveDiscount = useMutation(api.discounts.saveDiscount);
  const deleteDiscount = useMutation(api.discounts.deleteDiscount);
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [percent, setPercent] = useState("10");
  const [active, setActive] = useState(true);
  const [maxUses, setMaxUses] = useState("");
  const [expiry, setExpiry] = useState("");
  const [note, setNote] = useState("");

  const reset = () => {
    setEditingId(null);
    setCode("");
    setPercent("10");
    setActive(true);
    setMaxUses("");
    setExpiry("");
    setNote("");
  };

  const startEdit = (row: Overview["discountCodes"][number]) => {
    setEditingId(row._id);
    setCode(row.code);
    setPercent(String(row.percent));
    setActive(row.active);
    setMaxUses(row.maxUses === null ? "" : String(row.maxUses));
    setExpiry(row.expiresAt ? new Date(row.expiresAt).toISOString().slice(0, 10) : "");
    setNote(row.note);
    setMsg(null);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const p = Number(percent);
    if (!Number.isFinite(p) || p < 1 || p > 100 || !Number.isInteger(p)) {
      setMsg({ ok: false, text: "النسبة يجب أن تكون رقمًا صحيحًا من 1 إلى 100." });
      return;
    }
    const max = maxUses.trim() === "" ? undefined : Number(maxUses);
    if (max !== undefined && (!Number.isInteger(max) || max < 1)) {
      setMsg({ ok: false, text: "حد الاستخدام يجب أن يكون رقمًا صحيحًا موجبًا أو فارغًا." });
      return;
    }
    const expiresAt = expiry ? new Date(`${expiry}T23:59:59`).getTime() : undefined;
    setBusy(true);
    try {
      const res: { ok: boolean; error?: string } = await saveDiscount({
        id: editingId ? (editingId as Id<"discountCodes">) : undefined,
        code,
        percent: p,
        active,
        maxUses: max,
        expiresAt,
        note: note.trim() || undefined,
      });
      if (res.ok) {
        setMsg({ ok: true, text: editingId ? "تم تعديل الكود." : "تم إنشاء الكود." });
        reset();
      } else {
        setMsg({ ok: false, text: saveErrorText(res.error ?? "") });
      }
    } catch {
      setMsg({ ok: false, text: "تعذّر الاتصال بالخادم. حاول مرة أخرى." });
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (row: Overview["discountCodes"][number]) => {
    if (!window.confirm(`حذف كود الخصم ${row.code}؟`)) return;
    setMsg(null);
    setBusy(true);
    try {
      const res: { ok: boolean; error?: string } = await deleteDiscount({
        id: row._id as Id<"discountCodes">,
      });
      if (res.ok) setMsg({ ok: true, text: "تم حذف الكود." });
      else setMsg({ ok: false, text: saveErrorText(res.error ?? "") });
    } catch {
      setMsg({ ok: false, text: "تعذّر الاتصال بالخادم. حاول مرة أخرى." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <p className="text-sm leading-7 text-muted">
        يكتب الطالب كود الخصم في نموذج طلب الاشتراك (صفحة الأسعار) فيُخصم النسبة من سعر الباقة،
        ويتحقق الخادم من صلاحية الكود عند إرسال الطلب وعند الموافقة.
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

      <form onSubmit={onSubmit} className="card grid gap-3 p-4 sm:grid-cols-3">
        <div className="text-sm font-extrabold text-navy sm:col-span-3">
          {editingId ? "تعديل كود خصم" : "إنشاء كود خصم جديد"}
        </div>
        <label className="text-xs">
          <span className="mb-1 block font-bold text-navy">الكود</span>
          <input
            type="text"
            dir="ltr"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="RAMADAN20"
            maxLength={24}
            className="field"
            disabled={busy}
            required
          />
        </label>
        <label className="text-xs">
          <span className="mb-1 block font-bold text-navy">نسبة الخصم %</span>
          <input
            type="number"
            min={1}
            max={100}
            value={percent}
            onChange={(e) => setPercent(e.target.value)}
            className="field"
            disabled={busy}
            required
          />
        </label>
        <label className="text-xs">
          <span className="mb-1 block font-bold text-navy">
            حد الاستخدام <span className="font-normal text-muted">(اختياري)</span>
          </span>
          <input
            type="number"
            min={1}
            value={maxUses}
            onChange={(e) => setMaxUses(e.target.value)}
            placeholder="بدون حد"
            className="field"
            disabled={busy}
          />
        </label>
        <label className="text-xs">
          <span className="mb-1 block font-bold text-navy">
            تاريخ الانتهاء <span className="font-normal text-muted">(اختياري)</span>
          </span>
          <input
            type="date"
            value={expiry}
            onChange={(e) => setExpiry(e.target.value)}
            className="field"
            disabled={busy}
          />
        </label>
        <label className="text-xs sm:col-span-2">
          <span className="mb-1 block font-bold text-navy">
            ملاحظة <span className="font-normal text-muted">(اختياري)</span>
          </span>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={120}
            placeholder="مثال: خصم افتتاح الفصل الثاني"
            className="field"
            disabled={busy}
          />
        </label>
        <div className="flex flex-wrap items-center gap-4 sm:col-span-3">
          <label className="inline-flex items-center gap-2 text-sm font-semibold text-navy">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              disabled={busy}
              className="h-4 w-4 accent-[#0a1d37]"
            />
            مفعّل
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className="btn-navy text-sm disabled:opacity-60">
              {busy ? "جارٍ الحفظ…" : editingId ? "حفظ التعديل" : "إنشاء الكود"}
            </button>
            {editingId ? (
              <button
                type="button"
                onClick={reset}
                disabled={busy}
                className="rounded-xl border border-line bg-white px-4 py-2 text-sm font-bold text-muted hover:bg-cream"
              >
                إلغاء التعديل
              </button>
            ) : null}
          </div>
        </div>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-slate-50 text-muted">
            <tr>
              <th className="px-3 py-2 text-right">الكود</th>
              <th className="px-3 py-2 text-right">الخصم</th>
              <th className="px-3 py-2 text-right">الاستخدام</th>
              <th className="px-3 py-2 text-right">الانتهاء</th>
              <th className="px-3 py-2 text-right">الحالة</th>
              <th className="px-3 py-2 text-right">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {overview.discountCodes.map((d) => {
              const expired = d.expiresAt !== null && d.expiresAt <= nowMs();
              const usedUp = d.maxUses !== null && d.uses >= d.maxUses;
              return (
                <tr key={d._id} className="border-t align-top">
                  <td dir="ltr" className="px-3 py-2 text-right font-bold text-navy">
                    {d.code}
                    {d.note ? (
                      <div dir="rtl" className="text-[11px] font-normal text-muted">
                        {d.note}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-3 py-2 font-extrabold text-navy">{d.percent}%</td>
                  <td className="px-3 py-2 text-xs">
                    {d.uses}
                    {d.maxUses !== null ? ` / ${d.maxUses}` : " (بدون حد)"}
                  </td>
                  <td className="px-3 py-2 text-xs">
                    {d.expiresAt ? formatDateAr(d.expiresAt) : "—"}
                  </td>
                  <td className="px-3 py-2">
                    {!d.active ? (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">
                        متوقف
                      </span>
                    ) : expired ? (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-800">
                        منتهي
                      </span>
                    ) : usedUp ? (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-800">
                        استُنفد
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                        نشط
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-3 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => startEdit(d)}
                        disabled={busy}
                        className="text-navy-3 hover:underline disabled:opacity-40"
                      >
                        تعديل
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDelete(d)}
                        disabled={busy}
                        className="text-red-700 hover:underline disabled:opacity-40"
                      >
                        حذف
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {overview.discountCodes.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-muted">
                  لا توجد أكواد خصم بعد.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
