"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { useConvex } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { useSignUpWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { api } from "../../../convex/_generated/api";
import { CONVEX_CONFIGURED } from "@/lib/convex-ready";
import { SetupNotice } from "@/components/setup-notice";
import {
  EMAIL_RE,
  MIN_PASSWORD_LENGTH,
  normalizePhone,
  normalizeUsername,
  USERNAME_RE,
} from "@/lib/auth-validation";

export default function RegisterPage() {
  if (!CONVEX_CONFIGURED) return <SetupNotice />;
  return <RegisterForm />;
}

type SignUpUserError = {
  error: string;
  minimumLength?: number;
  maximumLength?: number;
};

function signUpErrorText(e: SignUpUserError): string {
  switch (e.error) {
    case "USERNAME_TAKEN":
      return "اسم المستخدم مستخدم بالفعل. اختر اسمًا آخر.";
    case "USERNAME_TOO_SHORT":
      return `اسم المستخدم قصير جدًا (${e.minimumLength ?? 3} أحرف على الأقل).`;
    case "USERNAME_TOO_LONG":
      return "اسم المستخدم طويل جدًا.";
    case "USERNAME_HAS_SURROUNDING_WHITESPACE":
      return "اسم المستخدم لا يبدأ ولا ينتهي بمسافة.";
    case "USERNAME_HAS_INVALID_CHARACTERS":
      return "اسم المستخدم يحتوي على رموز غير مسموحة.";
    case "PASSWORD_TOO_SHORT":
      return `كلمة السر قصيرة جدًا (${e.minimumLength ?? MIN_PASSWORD_LENGTH} أحرف على الأقل).`;
    case "PASSWORD_TOO_LONG":
      return "كلمة السر طويلة جدًا.";
    case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
      return "كلمة السر لا تبدأ ولا تنتهي بمسافة.";
    case "PASSWORD_TOO_COMMON":
      return "كلمة السر شائعة جدًا. اختر كلمة أقوى.";
    default:
      return "تعذّر إنشاء الحساب. حاول مرة أخرى.";
  }
}

function profileErrorText(code: string): string {
  switch (code) {
    case "PHONE_TAKEN":
      return "رقم التليفون مستخدم بحساب آخر.";
    case "USERNAME_TAKEN":
      return "اسم المستخدم مستخدم بالفعل.";
    case "EMAIL_TAKEN":
      return "البريد الإلكتروني مستخدم بحساب آخر.";
    case "INVALID_NAME":
      return "اكتب الاسم الكامل (حرفان على الأقل).";
    case "INVALID_USERNAME":
      return "اسم المستخدم: 3 إلى 20 حرفًا إنجليزيًا صغيرًا أو أرقامًا أو _، ولا يكون رقم تليفون.";
    case "INVALID_PHONE":
      return "رقم التليفون غير صحيح. اكتبه مثل 01012345678.";
    case "INVALID_EMAIL":
      return "البريد الإلكتروني غير صحيح.";
    default:
      return "تعذّر حفظ البيانات. حاول مرة أخرى.";
  }
}

function RegisterForm() {
  const router = useRouter();
  const convex = useConvex();
  const { signUp, pending } = useSignUpWithUsernamePassword(api.auth);
  const { signOut } = useAuthActions();

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = name.trim();
    const cleanUsername = normalizeUsername(username);
    const cleanPhone = normalizePhone(phone);
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setError("اكتب الاسم الكامل (حرفان على الأقل).");
      return;
    }
    if (!USERNAME_RE.test(cleanUsername) || normalizePhone(cleanUsername) !== null) {
      setError(
        "اسم المستخدم: 3 إلى 20 حرفًا إنجليزيًا صغيرًا أو أرقامًا أو _، ولا يكون رقم تليفون.",
      );
      return;
    }
    if (!cleanPhone) {
      setError("رقم التليفون غير صحيح. اكتبه مثل 01012345678.");
      return;
    }
    if (cleanEmail && !EMAIL_RE.test(cleanEmail)) {
      setError("البريد الإلكتروني غير صحيح.");
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`كلمة السر يجب أن تكون ${MIN_PASSWORD_LENGTH} أحرف على الأقل.`);
      return;
    }

    setBusy(true);
    try {
      // فحص مبكر: هل الرقم متاح؟
      const available: boolean = await convex.query(api.users.isPhoneAvailable, {
        phone: cleanPhone,
      });
      if (!available) {
        setError("رقم التليفون مستخدم بحساب آخر.");
        return;
      }

      // 1) إنشاء الحساب (اسم المستخدم + كلمة السر) وبدء الجلسة.
      const result = await signUp({ username: cleanUsername, password });
      if (result.status !== "complete") {
        setError(signUpErrorText(result.userError));
        return;
      }

      // 2) حفظ الاسم والهاتف والبريد في سجل المستخدم.
      const profile: { ok: boolean; error?: string } = await convex.mutation(
        api.users.completeProfile,
        {
          name: cleanName,
          username: cleanUsername,
          phone: cleanPhone,
          email: cleanEmail || undefined,
        },
      );
      if (!profile.ok) {
        // لم يكتمل الحساب: نخرج من الجلسة حتى لا يبقى حساب بلا بيانات.
        await signOut();
        setError(profileErrorText(profile.error ?? ""));
        return;
      }

      router.replace("/student");
    } catch {
      setError("تعذّر الاتصال بالخادم. تأكد من الإنترنت وحاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  };

  const disabled = pending || busy;

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <h1 className="mb-1 text-2xl font-bold">إنشاء حساب طالب</h1>
      <p className="mb-6 text-sm text-slate-600">
        سجّل بالاسم واسم المستخدم ورقم التليفون. يمكنك بعد ذلك الدخول باسم
        المستخدم أو رقم التليفون.
      </p>

      <form method="post" onSubmit={onSubmit} className="space-y-4 rounded-lg border bg-white p-5">
        <label className="block text-sm">
          <span className="mb-1 block font-medium">الاسم الكامل</span>
          <input
            type="text"
            name="name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded border px-3 py-2"
            disabled={disabled}
            required
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">اسم المستخدم</span>
          <input
            type="text"
            name="username"
            autoComplete="username"
            dir="ltr"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="ahmed_2010"
            className="w-full rounded border px-3 py-2 text-left"
            disabled={disabled}
            required
          />
          <span className="mt-1 block text-xs text-slate-500">
            3 إلى 20 حرفًا إنجليزيًا صغيرًا أو أرقامًا أو _.
          </span>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">رقم التليفون</span>
          <input
            type="tel"
            name="phone"
            autoComplete="tel"
            dir="ltr"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="01012345678"
            className="w-full rounded border px-3 py-2 text-left"
            disabled={disabled}
            required
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">
            البريد الإلكتروني <span className="font-normal text-slate-400">(اختياري)</span>
          </span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="student@gmail.com"
            className="w-full rounded border px-3 py-2 text-left"
            disabled={disabled}
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">كلمة السر</span>
          <input
            type="password"
            name="new-password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={MIN_PASSWORD_LENGTH}
            className="w-full rounded border px-3 py-2"
            disabled={disabled}
            required
          />
          <span className="mt-1 block text-xs text-slate-500">
            {MIN_PASSWORD_LENGTH} أحرف على الأقل.
          </span>
        </label>

        {error ? (
          <p role="alert" className="rounded border border-red-300 bg-red-50 p-2 text-sm">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={disabled}
          className="w-full rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-60"
        >
          {disabled ? "جارٍ إنشاء الحساب…" : "إنشاء الحساب"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        لديك حساب بالفعل؟{" "}
        <Link href="/login" className="text-blue-600 hover:underline">
          تسجيل الدخول
        </Link>
      </p>
    </main>
  );
}
