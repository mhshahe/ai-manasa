"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { formatDateAr, daysLeft, formatEGP } from "@/lib/format";

// التنبيهات: اشتراكات قاربت على الانتهاء + طلبات جديدة بانتظار المراجعة،
// مع زر واتساب جاهز (wa.me) لفتح المحادثة برسالة مكتوبة مسبقًا — بضغطة واحدة.

type AlertData = {
  expiring: {
    _id: string;
    title: string;
    expiresAt: number;
    student: { name: string | null; phone: string | null };
  }[];
  pending: {
    _id: string;
    title: string;
    price: number;
    discountCode: string;
    createdAt: number;
    student: { name: string | null; phone: string | null };
  }[];
};

function waLink(phone: string | null, text: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  // تحويل الرقم المصري المحلي 01xxxxxxxxx إلى 201xxxxxxxxx.
  const intl = digits.startsWith("0") ? `20${digits.slice(1)}` : digits.startsWith("20") ? digits : `20${digits}`;
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}

export function AlertsPanel() {
  const data = useQuery(api.alerts.adminAlerts) as AlertData | undefined;

  if (data === undefined) {
    return <p className="text-muted">جارٍ تحميل التنبيهات…</p>;
  }

  return (
    <div className="space-y-6">
      <p className="text-sm leading-7 text-muted">
        تذكيرات جاهزة للإرسال عبر واتساب (يفتح المحادثة برسالة مكتوبة — أرسلها بنفسك من هاتفك)
        للطلاب الذين قارب اشتراكهم على الانتهاء، ورسالة تأكيد استلام لطلبات الاشتراك الجديدة.
      </p>

      <section className="card p-4 sm:p-5">
        <h2 className="mb-1 text-sm font-extrabold text-navy">
          اشتراكات تنتهي خلال 5 أيام ({data.expiring.length})
        </h2>
        {data.expiring.length === 0 ? (
          <p className="mt-2 text-sm text-muted">لا توجد اشتراكات قاربت على الانتهاء.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {data.expiring.map((s) => {
              const left = daysLeft(s.expiresAt);
              const name = s.student.name ?? "طالب";
              const msg = `مرحبًا ${name}، اشتراكك في «${s.title}» ينتهي بتاريخ ${formatDateAr(
                s.expiresAt,
              )} (متبقٍ ${left} ${left === 1 ? "يوم" : "أيام"}). جدّد الآن لتستمر دروسك واختباراتك على المنصة.`;
              const wa = waLink(s.student.phone, msg);
              return (
                <li
                  key={s._id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-navy">{name}</div>
                    <div className="text-xs text-muted">
                      {s.title} · ينتهي {formatDateAr(s.expiresAt)} · متبقٍ {left}{" "}
                      {left === 1 ? "يوم" : "أيام"}
                      {s.student.phone ? (
                        <>
                          {" · "}
                          <a href={`tel:${s.student.phone}`} dir="ltr" className="font-bold text-navy-3">
                            {s.student.phone}
                          </a>
                        </>
                      ) : null}
                    </div>
                  </div>
                  {wa ? (
                    <a
                      href={wa}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      تذكير واتساب
                    </a>
                  ) : (
                    <span className="text-xs text-muted">لا يوجد رقم تليفون</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card p-4 sm:p-5">
        <h2 className="mb-1 text-sm font-extrabold text-navy">
          طلبات اشتراك بانتظار المراجعة ({data.pending.length})
        </h2>
        {data.pending.length === 0 ? (
          <p className="mt-2 text-sm text-muted">لا توجد طلبات جديدة.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {data.pending.map((r) => {
              const name = r.student.name ?? "طالب";
              const msg = `مرحبًا ${name}، وصلنا طلب اشتراكك في «${r.title}» بمبلغ ${formatEGP(
                r.price,
              )}${r.discountCode ? ` (بكود خصم ${r.discountCode})` : ""}. سنراجع إثبات الدفع ونفعّل الاشتراك على حسابك في أقرب وقت.`;
              const wa = waLink(r.student.phone, msg);
              return (
                <li
                  key={r._id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-white px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-navy">{name}</div>
                    <div className="text-xs text-muted">
                      {r.title} · {formatEGP(r.price)}
                      {r.discountCode ? ` · كود ${r.discountCode}` : ""} · أُرسل{" "}
                      {formatDateAr(r.createdAt)}
                      {r.student.phone ? (
                        <>
                          {" · "}
                          <a href={`tel:${r.student.phone}`} dir="ltr" className="font-bold text-navy-3">
                            {r.student.phone}
                          </a>
                        </>
                      ) : null}
                    </div>
                  </div>
                  {wa ? (
                    <a
                      href={wa}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      تأكيد الاستلام واتساب
                    </a>
                  ) : (
                    <span className="text-xs text-muted">لا يوجد رقم تليفون</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
