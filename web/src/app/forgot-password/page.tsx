"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { CONVEX_CONFIGURED } from "@/lib/convex-ready";
import { SetupNotice } from "@/components/setup-notice";
import { AuthShell } from "@/components/auth-shell";
import { SITE } from "@/lib/site";
import { normalizePhone, normalizeUsername, USERNAME_RE } from "@/lib/auth-validation";

export default function ForgotPasswordPage() {
  if (!CONVEX_CONFIGURED) return <SetupNotice />;
  return <ForgotForm />;
}

function ForgotForm() {
  const requestReset = useMutation(api.requests.requestPasswordReset);
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const t = SITE.teacher;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanUsername = normalizeUsername(username);
    const cleanPhone = normalizePhone(phone);
    if (!USERNAME_RE.test(cleanUsername)) {
      setError("اكتب اسم المستخدم بشكل صحيح (أحرف إنجليزية وأرقام و_، من 3 إلى 20).");
      return;
    }
    if (!cleanPhone) {
      setError("رقم التليفون غير صحيح. اكتبه مثل 01012345678.");
      return;
    }
    setBusy(true);
    try {
      await requestReset({ username: cleanUsername, phone: cleanPhone });
      setSent(true);
    } catch {
      setError("تعذّر الاتصال بالخادم. حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="نسيت كلمة السر؟"
      subtitle="لا نرسل رسائل بريد تلقائية. أرسل طلب إعادة تعيين، ويعيد لك المهندس كلمة سر جديدة بعد التأكد من بياناتك."
    >
      {sent ? (
        <div className="space-y-4">
          <p
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-7 text-emerald-900"
          >
            تم استلام طلبك. إذا كانت البيانات مطابقة لبيانات حسابك، سيعيد المهندس تعيين كلمة السر
            قريبًا ويبلغك بكلمة السر الجديدة على رقم تليفونك. تواصل معه لتأكيد الطلب بسرعة.
          </p>
          <div className="flex flex-wrap gap-2 text-sm">
            {t.phones.map((p) => (
              <a
                key={p}
                href={`tel:${p}`}
                dir="ltr"
                className="rounded-xl border border-line bg-white px-3 py-1.5 font-semibold text-navy hover:bg-cream"
              >
                {p}
              </a>
            ))}
          </div>
          <Link href="/login" className="btn-navy block w-full text-center text-sm">
            العودة إلى تسجيل الدخول
          </Link>
        </div>
      ) : (
        <form method="post" onSubmit={onSubmit} className="space-y-4">
          <label className="block text-sm">
            <span className="mb-1.5 block font-bold text-navy">اسم المستخدم</span>
            <input
              type="text"
              name="username"
              autoComplete="username"
              dir="ltr"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="ahmed_2010"
              className="field text-left"
              disabled={busy}
              required
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1.5 block font-bold text-navy">رقم التليفون المسجَّل</span>
            <input
              type="tel"
              name="phone"
              autoComplete="tel"
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01012345678"
              className="field text-left"
              disabled={busy}
              required
            />
          </label>
          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm leading-7 text-red-800"
            >
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-navy px-4 py-3 font-extrabold text-white transition hover:bg-navy-2 disabled:opacity-60"
          >
            {busy ? "جارٍ الإرسال…" : "إرسال طلب إعادة التعيين"}
          </button>
          <p className="text-xs leading-6 text-muted">
            تذكر كلمة السر؟{" "}
            <Link href="/login" className="font-bold text-navy-3 underline underline-offset-4">
              تسجيل الدخول
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
