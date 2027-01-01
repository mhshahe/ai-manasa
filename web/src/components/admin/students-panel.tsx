"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import type { Id } from "../../../convex/_generated/dataModel";
import { api } from "../../../convex/_generated/api";
import { formatDateAr } from "@/lib/format";
import { downloadCsv } from "@/lib/csv";
import { saveErrorText, type Overview } from "./types";

type Msg = { ok: boolean; text: string } | null;

function norm(s: string): string {
  return s
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .trim()
    .toLowerCase();
}

// الطلاب: بحث + إيقاف/تفعيل حساب + إعادة تعيين كلمة السر + تصدير CSV + طلبات «نسيت كلمة السر».
export function StudentsPanel({ overview }: { overview: Overview }) {
  const setBlocked = useMutation(api.admin.setBlocked);
  const adminResetPassword = useMutation(api.requests.adminResetPassword);

  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const [resetFor, setResetFor] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const [now] = useState(() => Date.now());
  const q = norm(query);
  const students = overview.students.filter((s) => {
    if (!q) return true;
    return [s.name ?? "", s.username ?? "", s.phone ?? "", s.email ?? ""].some((v) =>
      norm(v).includes(q),
    );
  });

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
      return res.ok;
    } catch {
      setMsg({ ok: false, text: "تعذّر الاتصال بالخادم. حاول مرة أخرى." });
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const exportCsv = () => {
    downloadCsv(
      "students.csv",
      ["الاسم", "اسم المستخدم", "التليفون", "البريد", "الدور", "الحالة", "تاريخ التسجيل"],
      students.map((s) => [
        s.name ?? "",
        s.username ?? "",
        s.phone ?? "",
        s.email ?? "",
        s.role === "admin" ? "مدير" : "طالب",
        s.blocked ? "موقوف" : "نشط",
        s.createdAt ? formatDateAr(s.createdAt) : "",
      ]),
    );
  };

  return (
    <div className="space-y-4">
      {overview.resetRequests.length > 0 ? (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <h3 className="text-sm font-extrabold text-amber-900">
            طلبات «نسيت كلمة السر» ({overview.resetRequests.length})
          </h3>
          <p className="mt-1 text-xs leading-6 text-amber-900">
            هؤلاء الطلاب طلبوا إعادة تعيين كلمة السر من صفحة الدخول (تطابق اسم المستخدم مع رقم
            التليفون). حدّد كلمة سر مؤقتة لهم من زر «إعادة تعيين كلمة السر» في الجدول ثم أبلغهم بها.
          </p>
          <ul className="mt-2 space-y-1 text-sm">
            {overview.resetRequests.map((r) => (
              <li key={r._id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-bold text-amber-900">{r.student.name ?? "—"}</span>
                <span dir="ltr" className="text-xs text-amber-800">
                  {r.student.username ? `@${r.student.username}` : ""}{" "}
                  {r.student.phone ?? ""}
                </span>
                <span className="text-xs text-amber-800">{formatDateAr(r.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث بالاسم أو اسم المستخدم أو التليفون…"
            className="field w-64 max-w-full"
            aria-label="بحث في الطلاب"
          />
          <span className="text-xs text-muted">
            {students.length} من {overview.students.length} حساب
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

      <div className="overflow-x-auto card">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-muted">
            <tr>
              <th className="px-3 py-2 text-right">الاسم</th>
              <th className="px-3 py-2 text-right">اسم المستخدم</th>
              <th className="px-3 py-2 text-right">التليفون</th>
              <th className="px-3 py-2 text-right">الدور</th>
              <th className="px-3 py-2 text-right">الحالة</th>
              <th className="px-3 py-2 text-right">اشتراكات نشطة</th>
              <th className="px-3 py-2 text-right">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => {
              const activeCount = overview.subscriptions.filter(
                (x) => x.userId === s._id && x.expiresAt > now,
              ).length;
              const busy = busyId === s._id;
              const openReset = resetFor === s._id;
              return (
                <tr key={s._id} className="border-t align-top">
                  <td className="px-3 py-2">
                    <div className="font-semibold text-navy">{s.name ?? "—"}</div>
                    {s.createdAt ? (
                      <div className="text-[11px] text-muted">
                        سجّل {formatDateAr(s.createdAt)}
                      </div>
                    ) : null}
                    {s.referrals > 0 ? (
                      <div className="text-[11px] font-semibold text-emerald-700">
                        إحالات: {s.referrals}
                      </div>
                    ) : null}
                    {s.referredByName ? (
                      <div className="text-[11px] text-muted">دعوة من: {s.referredByName}</div>
                    ) : null}
                  </td>
                  <td dir="ltr" className="px-3 py-2 text-right">
                    {s.username ?? "—"}
                    {s.referralCode ? (
                      <div className="text-[11px] text-muted">كود: {s.referralCode}</div>
                    ) : null}
                  </td>
                  <td dir="ltr" className="px-3 py-2 text-right">
                    {s.phone ?? "—"}
                  </td>
                  <td className="px-3 py-2">{s.role === "admin" ? "مدير" : "طالب"}</td>
                  <td className="px-3 py-2">
                    {s.blocked ? (
                      <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700">
                        موقوف
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                        نشط
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {activeCount > 0 ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                        {activeCount}
                      </span>
                    ) : (
                      <span className="text-xs text-muted">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold">
                      {s.role === "student" ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            if (
                              !window.confirm(
                                s.blocked
                                  ? "إلغاء إيقاف هذا الحساب؟"
                                  : "إيقاف هذا الحساب؟ لن يصل الطالب إلى الدروس والاختبارات.",
                              )
                            ) {
                              return;
                            }
                            void run(
                              s._id,
                              () =>
                                setBlocked({
                                  userId: s._id as Id<"users">,
                                  blocked: !s.blocked,
                                }),
                              s.blocked ? "تم إلغاء إيقاف الحساب." : "تم إيقاف الحساب.",
                            );
                          }}
                          className={
                            (s.blocked
                              ? "text-emerald-700"
                              : "text-amber-700") + " hover:underline disabled:opacity-40"
                          }
                        >
                          {s.blocked ? "إلغاء الإيقاف" : "إيقاف الحساب"}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setResetFor(openReset ? null : s._id);
                          setNewPassword("");
                        }}
                        className="text-navy-3 hover:underline disabled:opacity-40"
                      >
                        إعادة تعيين كلمة السر
                      </button>
                    </div>
                    {openReset ? (
                      <form
                        className="mt-2 flex flex-wrap items-center gap-1.5"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (newPassword.length < 10) {
                            setMsg({
                              ok: false,
                              text: "كلمة السر الجديدة يجب أن تكون 10 أحرف على الأقل.",
                            });
                            return;
                          }
                          const ok = await run(
                            s._id,
                            () =>
                              adminResetPassword({
                                userId: s._id as Id<"users">,
                                newPassword,
                              }),
                            `تم تعيين كلمة سر جديدة لـ ${s.name ?? "الطالب"}. أبلغه بها.`,
                          );
                          if (ok) {
                            setResetFor(null);
                            setNewPassword("");
                          }
                        }}
                      >
                        <input
                          type="text"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="كلمة سر مؤقتة (10 أحرف+)"
                          className="field w-48 text-xs"
                          disabled={busy}
                          minLength={10}
                          required
                        />
                        <button
                          type="submit"
                          disabled={busy}
                          className="rounded-lg bg-navy px-3 py-1.5 text-xs font-bold text-white hover:bg-navy-2 disabled:opacity-50"
                        >
                          {busy ? "…" : "تطبيق"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setResetFor(null)}
                          className="text-xs text-muted hover:text-navy"
                        >
                          إلغاء
                        </button>
                      </form>
                    ) : null}
                  </td>
                </tr>
              );
            })}
            {students.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-muted">
                  {overview.students.length === 0
                    ? "لا توجد حسابات بعد."
                    : "لا توجد نتائج مطابقة للبحث."}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted">
        لتعيين مدير: افتح لوحة Convex ← Data ← جدول users ← عدّل الحقل role إلى admin. الحساب
        الموقوف لا يصل إلى أي درس أو اختبار ولا إلى الاختبار الشامل.
      </p>
    </div>
  );
}
