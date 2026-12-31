"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { useConvex } from "convex/react";
import { useSignInWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { api } from "../../../convex/_generated/api";
import { CONVEX_CONFIGURED } from "@/lib/convex-ready";
import { SetupNotice } from "@/components/setup-notice";
import { AuthShell } from "@/components/auth-shell";

export default function LoginPage() {
  if (!CONVEX_CONFIGURED) return <SetupNotice />;
  return <LoginForm />;
}

type SignInUserError = {
  error: string;
  minimumLength?: number;
  maximumLength?: number;
  retryAfterMs?: number;
};

function signInErrorText(e: SignInUserError): string {
  switch (e.error) {
    case "USER_NOT_FOUND":
      return "لا يوجد حساب بهذا الاسم أو الرقم. تأكد من البيانات أو أنشئ حسابًا جديدًا.";
    case "INVALID_CREDENTIALS":
      return "كلمة السر غير صحيحة.";
    case "RATE_LIMITED":
      return `محاولات كثيرة. حاول مرة أخرى بعد ${Math.ceil((e.retryAfterMs ?? 0) / 1000)} ثانية.`;
    case "PASSWORD_TOO_SHORT":
      return `كلمة السر قصيرة جدًا (${e.minimumLength ?? 10} أحرف على الأقل).`;
    case "PASSWORD_TOO_LONG":
      return "كلمة السر طويلة جدًا.";
    case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
      return "كلمة السر لا تبدأ ولا تنتهي بمسافة.";
    default:
      return "تعذّر تسجيل الدخول. حاول مرة أخرى.";
  }
}

function LoginForm() {
  const router = useRouter();
  const convex = useConvex();
  const { signIn, pending } = useSignInWithUsernamePassword(api.auth);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const raw = identifier.trim();
    if (!raw || !password) {
      setError("اكتب اسم المستخدم أو رقم التليفون، وكلمة السر.");
      return;
    }
    // نحوّل رقم التليفون إلى اسم المستخدم المخزَّن، ثم ندخل باسم المستخدم وكلمة السر.
    const username: string | null = await convex.query(
      api.users.usernameForLogin,
      { identifier: raw },
    );
    if (!username) {
      setError("لا يوجد حساب مسجَّل بهذا الرقم.");
      return;
    }
    const result = await signIn({ username, password });
    if (result.status === "complete") {
      router.replace("/student");
      return;
    }
    setError(signInErrorText(result.userError));
  };

  return (
    <AuthShell
      title="تسجيل الدخول"
      subtitle="ادخل باسم المستخدم أو رقم التليفون وكلمة السر للوصول إلى لوحة طالبك وحفظ تقدّمك في الدروس."
    >
      <form method="post" onSubmit={onSubmit} className="space-y-4">
        <label className="block text-sm">
          <span className="mb-1.5 block font-bold text-navy">اسم المستخدم أو رقم التليفون</span>
          <input
            type="text"
            name="identifier"
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="مثال: ahmed_2010 أو 01012345678"
            className="field"
            disabled={pending}
            required
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 flex items-center justify-between font-bold text-navy">
            <span>كلمة السر</span>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-navy-3 underline underline-offset-4 hover:text-navy"
            >
              نسيت كلمة السر؟
            </Link>
          </span>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field"
            disabled={pending}
            required
          />
        </label>

        {error ? (
          <p role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm leading-7 text-red-800">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-xl bg-navy px-4 py-3 font-extrabold text-white transition hover:bg-navy-2 disabled:opacity-60"
        >
          {pending ? "جارٍ الدخول…" : "دخول"}
        </button>
      </form>

      <p className="mt-6 border-t border-line pt-5 text-center text-sm text-muted">
        ليس لديك حساب؟{" "}
        <Link
          href="/register"
          className="font-bold text-navy underline decoration-gold decoration-2 underline-offset-4 hover:text-navy-3"
        >
          إنشاء حساب جديد
        </Link>
      </p>
    </AuthShell>
  );
}
