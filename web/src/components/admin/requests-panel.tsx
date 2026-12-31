"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import type { Id } from "../../../convex/_generated/dataModel";
import { api } from "../../../convex/_generated/api";
import { formatDateAr, formatEGP } from "@/lib/format";
import { saveErrorText, type RequestRow } from "./types";

type Msg = { ok: boolean; text: string } | null;

// طلبات الاشتراك القادمة من الطلاب: مراجعة صورة إثبات الدفع ثم موافقة (تفعيل فوري) أو رفض.
export function RequestsPanel({ requests }: { requests: RequestRow[] }) {
  const approveRequest = useMutation(api.requests.approveRequest);
  const rejectRequest = useMutation(api.requests.rejectRequest);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const [afterCurrent, setAfterCurrent] = useState<Record<string, boolean>>({});

  const pending = requests.filter((r) => r.status === "pending");
  const reviewed = requests.filter((r) => r.status !== "pending").slice(0, 30);

  const approve = async (r: RequestRow) => {
    if (
      !window.confirm(
        `قبول طلب «${r.title}» للطالب ${r.student.name ?? ""} وتفعيل الاشتراك الآن؟`,
      )
    ) {
      return;
    }
    setMsg(null);
    setBusyId(r._id);
    try {
      const res: { ok: boolean; error?: string } = await approveRequest({
        id: r._id as Id<"subscriptionRequests">,
        startAfterCurrent: Boolean(afterCurrent[r._id]),
      });
      setMsg(
        res.ok
          ? { ok: true, text: "تم قبول الطلب وتفعيل الاشتراك على حساب الطالب." }
          : { ok: false, text: saveErrorText(res.error ?? "") },
      );
    } catch {
      setMsg({ ok: false, text: "تعذّر الاتصال بالخادم. حاول مرة أخرى." });
    } finally {
      setBusyId(null);
    }
  };

  const reject = async (r: RequestRow) => {
    const reason = window.prompt("سبب الرفض (اختياري — يظهر للطالب):", "");
    if (reason === null) return;
    setMsg(null);
    setBusyId(r._id);
    try {
      const res: { ok: boolean; error?: string } = await rejectRequest({
        id: r._id as Id<"subscriptionRequests">,
        reason: reason.trim() || undefined,
      });
      setMsg(
        res.ok
          ? { ok: true, text: "تم رفض الطلب." }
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
      <p className="text-sm text-muted">
        الطلبات المرسلة من صفحة الباقات مع صورة إثبات الدفع. راجع الصورة ثم اضغط «موافقة وتفعيل»
        فيُفتح المحتوى للطالب فورًا حسب لقطة الباقة وقت الطلب.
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

      {pending.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted">
          لا توجد طلبات اشتراك جديدة بانتظار المراجعة.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {pending.map((r) => {
            const busy = busyId === r._id;
            return (
              <article key={r._id} className="card flex flex-col gap-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-extrabold text-navy">{r.title}</h3>
                    <div className="text-xs text-muted">
                      {r.student.name ?? "—"} ·{" "}
                      <span dir="ltr">{r.student.phone ?? r.student.username ?? ""}</span>
                    </div>
                  </div>
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                    قيد المراجعة
                  </span>
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                  <span className="font-bold text-navy">{formatEGP(r.price)}</span>
                  <span>{r.durationDays} يومًا</span>
                  <span>{r.paymentMethod || "—"}</span>
                  <span>
                    {r.lessonSlugs.length} درس · {r.quizSlugs.length} اختبار
                  </span>
                  <span>{formatDateAr(r.createdAt)}</span>
                </div>
                {r.note ? <p className="text-sm leading-7 text-ink">{r.note}</p> : null}

                {r.screenshotUrl ? (
                  <a
                    href={r.screenshotUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-fit"
                    title="فتح صورة إثبات الدفع"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={r.screenshotUrl}
                      alt="صورة إثبات الدفع"
                      className="h-36 max-w-full rounded-xl border border-line object-contain"
                    />
                    <span className="mt-1 block text-xs font-semibold text-navy-3">
                      فتح الصورة بحجم كامل ↗
                    </span>
                  </a>
                ) : (
                  <p className="text-xs text-muted">لم تُرفق صورة إثبات دفع.</p>
                )}

                <label className="flex cursor-pointer items-start gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={Boolean(afterCurrent[r._id])}
                    onChange={(e) =>
                      setAfterCurrent((s) => ({ ...s, [r._id]: e.target.checked }))
                    }
                    className="mt-0.5 h-4 w-4 accent-[#0a1d37]"
                    disabled={busy}
                  />
                  <span>تجديد: ابدأ المدة الجديدة بعد انتهاء الاشتراك الحالي</span>
                </label>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => approve(r)}
                    className="rounded-xl bg-navy px-4 py-2 text-xs font-extrabold text-white hover:bg-navy-2 disabled:opacity-50"
                  >
                    {busy ? "جارٍ التنفيذ…" : "موافقة وتفعيل"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => reject(r)}
                    className="rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    رفض
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {reviewed.length > 0 ? (
        <section>
          <h3 className="mb-2 mt-6 text-sm font-extrabold text-navy">طلبات تمت مراجعتها</h3>
          <div className="overflow-x-auto card">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-muted">
                <tr>
                  <th className="px-3 py-2 text-right">الطالب</th>
                  <th className="px-3 py-2 text-right">الباقة</th>
                  <th className="px-3 py-2 text-right">المبلغ</th>
                  <th className="px-3 py-2 text-right">الحالة</th>
                  <th className="px-3 py-2 text-right">التاريخ</th>
                </tr>
              </thead>
              <tbody>
                {reviewed.map((r) => (
                  <tr key={r._id} className="border-t">
                    <td className="px-3 py-2">
                      <div className="font-bold text-navy">{r.student.name ?? "—"}</div>
                      <div className="text-xs text-muted" dir="ltr">
                        {r.student.phone ?? ""}
                      </div>
                    </td>
                    <td className="px-3 py-2">{r.title}</td>
                    <td className="whitespace-nowrap px-3 py-2">{formatEGP(r.price)}</td>
                    <td className="px-3 py-2">
                      {r.status === "approved" ? (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                          مقبول
                        </span>
                      ) : (
                        <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700">
                          مرفوض
                        </span>
                      )}
                      {r.adminNote ? (
                        <div className="mt-0.5 text-xs text-muted">{r.adminNote}</div>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-xs text-muted">
                      {r.reviewedAt ? formatDateAr(r.reviewedAt) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}
