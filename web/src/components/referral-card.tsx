"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { SITE } from "@/lib/site";

// بطاقة الإحالة: رابط دعوة بكود الطالب + عدد من سجّلوا بكوده.
export function ReferralCard({ code }: { code: string | null }) {
  const refs = useQuery(api.users.myReferrals);
  const [copied, setCopied] = useState(false);
  if (!code) return null;
  const link = `${SITE.url}/register?ref=${code}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">دعوة أصدقائك</h2>
      <div className="card p-4 sm:p-5">
        <p className="text-sm leading-7 text-muted">
          شارك رابط الدعوة مع زملائك. من يسجّل بكودك يُحسب ضمن إحالاتك.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-cream px-3 py-1.5 text-sm font-extrabold text-navy" dir="ltr">
            {code}
          </span>
          <span className="min-w-0 flex-1 truncate rounded-lg border border-line bg-white px-3 py-1.5 text-xs text-muted" dir="ltr">
            {link}
          </span>
          <button
            type="button"
            onClick={() => void copy()}
            className="rounded-lg bg-navy px-3 py-1.5 text-xs font-bold text-white hover:bg-navy-2"
          >
            {copied ? "✓ تم النسخ" : "نسخ الرابط"}
          </button>
        </div>
        <p className="mt-2 text-xs text-muted">
          عدد الطلاب الذين سجّلوا بكودك:{" "}
          <b className="text-navy">{refs === undefined ? "…" : refs.count}</b>
        </p>
      </div>
    </section>
  );
}
