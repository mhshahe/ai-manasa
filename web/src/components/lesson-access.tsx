"use client";

import Link from "next/link";
import { SITE } from "@/lib/site";

// بطاقة «المحتوى المدفوع»: تظهر بدل المحتوى المحمي عندما لا يسمح الخادم بالوصول.
export function LockCard({
  code,
  kind,
  signedIn,
  compact = false,
}: {
  code: string;
  kind: "lesson" | "quiz";
  signedIn: boolean;
  compact?: boolean;
}) {
  const title =
    kind === "lesson"
      ? `الدرس ${code} ضمن المحتوى المدفوع`
      : `اختبار الدرس ${code} ضمن المحتوى المدفوع`;
  const text =
    kind === "lesson"
      ? "لفتح شرح هذا الدرس والشرح التفاعلي المسموع واختباره، اشترك في إحدى الباقات، أو تواصل مع المهندس لتفعيل الدرس على حسابك."
      : "هذا الاختبار متاح ضمن الباقات المدفوعة. تصفّح الباقات والأسعار لمعرفة ما يشمله الاشتراك، أو تواصل معنا للتفعيل.";

  return (
    <div
      className={
        "card relative overflow-hidden text-center " +
        (compact ? "border-dashed p-6 sm:p-8" : "p-7 sm:p-10")
      }
    >
      {!compact ? (
        <div
          className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-l from-[#d9a53b] to-[#f2ce7a]"
          aria-hidden="true"
        />
      ) : null}
      <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-navy text-gold-2">
        <svg
          viewBox="0 0 24 24"
          width="26"
          height="26"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="5" y="10.5" width="14" height="10" rx="2.2" />
          <path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" />
          <circle cx="12" cy="15.5" r="1.3" fill="currentColor" stroke="none" />
        </svg>
      </span>
      <h2 className="mt-4 text-lg font-extrabold text-navy sm:text-xl">{title}</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-7 text-muted">{text}</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <Link href="/pricing" className="btn-navy text-sm">
          عرض الباقات والأسعار
        </Link>
        {!signedIn ? (
          <Link
            href="/login"
            className="rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-bold text-navy hover:bg-cream"
          >
            لدي حساب مشترك — تسجيل الدخول
          </Link>
        ) : null}
      </div>
      <p className="mt-4 text-xs text-muted">
        للاشتراك:{" "}
        <a
          href={`tel:${SITE.teacher.phones[0]}`}
          dir="ltr"
          className="font-bold text-navy-3 hover:underline"
        >
          {SITE.teacher.phones[0]}
        </a>
      </p>
    </div>
  );
}
