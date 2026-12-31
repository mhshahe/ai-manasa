import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "لا يوجد اتصال" };

export default function OfflinePage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-20 text-center">
      <div className="card p-8">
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
            <path d="M2 8.5a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0M8.5 15.5a6 6 0 0 1 7 0" />
            <circle cx="12" cy="19" r="1" fill="currentColor" stroke="none" />
          </svg>
        </span>
        <h1 className="mt-4 text-2xl font-extrabold text-navy">لا يوجد اتصال بالإنترنت</h1>
        <p className="mt-2 text-sm leading-7 text-muted">
          تعذّر فتح الصفحة دون اتصال. تحقق من الإنترنت ثم أعد المحاولة — الدروس التفاعلية
          والتسجيلات الصوتية تحتاج اتصالًا لتحميلها.
        </p>
        <Link href="/" className="btn-navy mt-6 text-sm">
          العودة إلى الرئيسية
        </Link>
      </div>
    </main>
  );
}
