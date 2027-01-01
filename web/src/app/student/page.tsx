"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import {
  AuthLoading,
  Authenticated,
  Unauthenticated,
  useMutation,
  useQuery,
} from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { api } from "../../../convex/_generated/api";
import { CONVEX_CONFIGURED } from "@/lib/convex-ready";
import { SetupNotice } from "@/components/setup-notice";
import { UNITS } from "@/lib/content";
import { normalizePhone } from "@/lib/auth-validation";
import { daysLeft, formatDateAr, formatEGP } from "@/lib/format";
import { StudyPlan } from "@/components/study-plan";
import { ReferralCard } from "@/components/referral-card";

const LESSON_TITLE = new Map<string, string>(
  UNITS.flatMap((u) => u.lessons.map((l) => [l.code, l.titleAr] as const)),
);

export default function StudentPage() {
  if (!CONVEX_CONFIGURED) return <SetupNotice />;
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <AuthLoading>
        <p className="text-muted">جارٍ التحميل…</p>
      </AuthLoading>
      <Unauthenticated>
        <RedirectToLogin />
      </Unauthenticated>
      <Authenticated>
        <StudentDashboard />
      </Authenticated>
    </main>
  );
}

function RedirectToLogin() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/login");
  }, [router]);
  return <p className="text-muted">جارٍ التحويل إلى صفحة الدخول…</p>;
}

type ProgressRow = {
  lessonSlug: string;
  done: boolean;
  lastPage?: number | null;
  updatedAt: number;
};

type SaveProfile = (args: {
  name: string;
  phone: string;
}) => Promise<{ ok: boolean; error?: string }>;

function ProfileForm({
  initialName,
  initialPhone,
  onSave,
  onDone,
}: {
  initialName: string;
  initialPhone: string;
  onSave: SaveProfile;
  onDone: () => void;
}) {
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const cleanName = name.trim();
    const cleanPhone = normalizePhone(phone);
    if (cleanName.length < 2) {
      setMsg("اكتب الاسم الكامل (حرفان على الأقل).");
      return;
    }
    if (!cleanPhone) {
      setMsg("رقم التليفون غير صحيح. اكتبه مثل 01012345678.");
      return;
    }
    setSaving(true);
    try {
      const res = await onSave({ name: cleanName, phone: cleanPhone });
      if (res.ok) {
        onDone();
      } else {
        setMsg(
          res.error === "PHONE_TAKEN"
            ? "رقم التليفون مستخدم بحساب آخر."
            : "تعذّر حفظ البيانات. حاول مرة أخرى.",
        );
      }
    } catch {
      setMsg("تعذّر الاتصال بالخادم. حاول مرة أخرى.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-3 card p-4 sm:grid-cols-2">
      <label className="text-sm">
        <span className="mb-1 block font-medium">الاسم الكامل</span>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded border px-3 py-2"
          disabled={saving}
          required
        />
      </label>
      <label className="text-sm">
        <span className="mb-1 block font-medium">رقم التليفون</span>
        <input
          type="tel"
          dir="ltr"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="01012345678"
          className="w-full rounded border px-3 py-2 text-left"
          disabled={saving}
          required
        />
      </label>
      {msg ? (
        <p role="alert" className="text-sm text-ink sm:col-span-2">
          {msg}
        </p>
      ) : null}
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded bg-navy px-4 py-2 text-white disabled:opacity-60"
        >
          {saving ? "جارٍ الحفظ…" : "حفظ البيانات"}
        </button>
      </div>
    </form>
  );
}

function ChangePasswordForm() {
  const changePassword = useMutation(api.auth.changePassword);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (newPassword.length < 10) {
      setMsg({ ok: false, text: "كلمة السر الجديدة يجب أن تكون 10 أحرف على الأقل." });
      return;
    }
    if (newPassword !== confirm) {
      setMsg({ ok: false, text: "تأكيد كلمة السر غير مطابق." });
      return;
    }
    setSaving(true);
    try {
      const res: {
        success?: boolean;
        userError?: { error: string };
      } = await changePassword({
        currentPassword,
        newPassword,
        signOutOtherSessions: true,
      });
      if (res.success) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirm("");
        setMsg({ ok: true, text: "تم تغيير كلمة السر، وأُنهيت الجلسات الأخرى لحسابك." });
      } else {
        const code = res.userError?.error ?? "";
        setMsg({ ok: false, text: changePasswordErrorText(code) });
      }
    } catch {
      setMsg({ ok: false, text: "تعذّر الاتصال بالخادم. حاول مرة أخرى." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="card grid gap-3 p-4 sm:grid-cols-3">
      <label className="text-sm">
        <span className="mb-1 block font-medium">كلمة السر الحالية</span>
        <input
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className="field"
          disabled={saving}
          required
        />
      </label>
      <label className="text-sm">
        <span className="mb-1 block font-medium">كلمة السر الجديدة</span>
        <input
          type="password"
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          minLength={10}
          className="field"
          disabled={saving}
          required
        />
      </label>
      <label className="text-sm">
        <span className="mb-1 block font-medium">تأكيد كلمة السر الجديدة</span>
        <input
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          minLength={10}
          className="field"
          disabled={saving}
          required
        />
      </label>
      {msg ? (
        <p
          role="status"
          className={
            "rounded-xl border p-3 text-sm sm:col-span-3 " +
            (msg.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-800")
          }
        >
          {msg.text}
        </p>
      ) : null}
      <div className="sm:col-span-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-navy px-4 py-2 text-sm font-bold text-white hover:bg-navy-2 disabled:opacity-60"
        >
          {saving ? "جارٍ التغيير…" : "تغيير كلمة السر"}
        </button>
        <span className="ms-3 text-xs text-muted">
          10 أحرف على الأقل. لتغيير كلمة السر يجب كتابة الحالية.
        </span>
      </div>
    </form>
  );
}

function changePasswordErrorText(code: string): string {
  switch (code) {
    case "INVALID_CREDENTIALS":
      return "كلمة السر الحالية غير صحيحة.";
    case "PASSWORD_TOO_SHORT":
      return "كلمة السر الجديدة قصيرة (10 أحرف على الأقل).";
    case "PASSWORD_TOO_COMMON":
      return "كلمة السر الجديدة شائعة جدًا. اختر كلمة أقوى.";
    case "PASSWORD_TOO_LONG":
      return "كلمة السر الجديدة طويلة جدًا.";
    case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
      return "كلمة السر لا تبدأ ولا تنتهي بمسافة.";
    case "RATE_LIMITED":
      return "محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.";
    default:
      return "تعذّر تغيير كلمة السر. حاول مرة أخرى.";
  }
}

type Me = {
  name?: string;
  username?: string;
  phone?: string;
  email?: string;
  role: "student" | "admin";
  blocked?: boolean;
  referralCode?: string;
} | null;

type Attempt = {
  _id: string;
  lessonSlug: string;
  correct: number;
  total: number;
  createdAt: number;
};

type SubRequest = {
  _id: string;
  title: string;
  price: number;
  status: "pending" | "approved" | "rejected";
  adminNote: string;
  createdAt: number;
};

function StudentDashboard() {
  const router = useRouter();
  const { signOut } = useAuthActions();
  const me: Me | undefined = useQuery(api.users.me);
  const progress: ProgressRow[] | undefined = useQuery(api.progress.listProgress);
  const access = useQuery(api.billing.myAccess);
  const attempts: Attempt[] | undefined = useQuery(api.learning.myAttempts);
  const requests: SubRequest[] | undefined = useQuery(api.requests.myRequests);
  const markDone = useMutation(api.progress.markDone);
  const completeProfile = useMutation(api.users.completeProfile);

  const [profileOpen, setProfileOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);

  if (
    me === undefined ||
    progress === undefined ||
    access === undefined ||
    attempts === undefined ||
    requests === undefined
  ) {
    return <p className="text-muted">جارٍ التحميل…</p>;
  }
  if (me === null) {
    return <p className="text-muted">لم يتم العثور على بيانات الحساب.</p>;
  }

  if (me.blocked) {
    return (
      <div className="space-y-4">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="text-2xl font-bold">لوحة الطالب</h1>
          <button
            type="button"
            className="rounded-xl border border-line bg-white px-3 py-1.5 text-sm font-semibold text-navy hover:bg-cream"
            onClick={async () => {
              await signOut();
              router.replace("/");
              router.refresh();
            }}
          >
            تسجيل الخروج
          </button>
        </header>
        <div className="card border-red-200 bg-red-50 p-6 text-sm leading-7 text-red-900">
          <p className="text-base font-extrabold">حسابك موقوف حاليًا.</p>
          <p className="mt-1">
            لا يمكن الوصول إلى الدروس والاختبارات من هذا الحساب. للاستفسار تواصل مع المهندس محمد
            شاهين على{" "}
            <a href="tel:01029966799" dir="ltr" className="font-bold underline">
              01029966799
            </a>
            .
          </p>
        </div>
      </div>
    );
  }

  const doneMap = new Map<string, boolean>(progress.map((p) => [p.lessonSlug, p.done]));
  const totalLessons = UNITS.reduce((a, u) => a + u.lessons.length, 0);
  const totalDone = UNITS.reduce(
    (a, u) => a + u.lessons.filter((l) => doneMap.get(l.code)).length,
    0,
  );
  const needProfile = !me.phone || !me.name;
  const showProfileForm = needProfile || profileOpen;
  const remaining = access.activeUntil ? daysLeft(access.activeUntil) : 0;
  const expiringSoon = access.activeUntil !== null && remaining > 0 && remaining <= 7;
  const pendingRequests = requests.filter((r) => r.status === "pending");
  const recentAttempts = attempts.slice(0, 12);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">لوحة الطالب</h1>
          <p className="mt-1 text-sm text-muted">
            مرحبًا {me.name ?? "طالب"} — {me.username ? `@${me.username}` : "—"}
          </p>
        </div>
        <button
          type="button"
          className="rounded-xl border border-line bg-white px-3 py-1.5 font-semibold text-navy hover:bg-cream text-sm"
          onClick={async () => {
            await signOut();
            router.replace("/");
            router.refresh();
          }}
        >
          تسجيل الخروج
        </button>
      </header>

      {expiringSoon ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-900">
          <b>تنبيه:</b> اشتراكك ينتهي بعد {remaining} يوم ({formatDateAr(access.activeUntil!)}).{" "}
          <Link href="/pricing" className="font-bold underline underline-offset-4">
            جدّد الآن من صفحة الباقات
          </Link>
          .
        </div>
      ) : null}

      {pendingRequests.length > 0 ? (
        <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm leading-7 text-sky-900">
          لديك {pendingRequests.length} طلب اشتراك قيد المراجعة. سيصلك التفعيل على حسابك بعد
          موافقة المهندس.
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="card p-4">
          <div className="text-2xl font-bold">
            {totalDone} من {totalLessons}
          </div>
          <div className="text-sm text-muted">دروس مكتملة</div>
        </div>
        <div className="card p-4">
          <div className="text-sm font-medium">رقم التليفون</div>
          <div dir="ltr" className="mt-1 text-right text-ink">
            {me.phone ?? "غير مسجَّل"}
          </div>
        </div>
        <div className="card p-4">
          <div className="text-sm font-medium">البريد الإلكتروني</div>
          <div dir="ltr" className="mt-1 truncate text-right text-ink">
            {me.email ?? "غير مسجَّل"}
          </div>
        </div>
      </section>

      {!me.blocked ? <StudyPlan progress={progress} /> : null}

      <ReferralCard code={me.referralCode ?? null} />

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">اشتراكي</h2>
          <Link href="/pricing" className="text-sm font-semibold text-navy-3 hover:underline">
            الباقات والأسعار
          </Link>
        </div>
        {!access.paywallEnabled ? (
          <p className="card p-4 text-sm text-muted">
            المحتوى مفتوح حاليًا للجميع — لا حاجة إلى اشتراك.
          </p>
        ) : access.admin ? (
          <p className="card p-4 text-sm text-muted">
            أنت مدير المنصة — كل الدروس والاختبارات مفتوحة لك.
          </p>
        ) : access.subscriptions.length === 0 ? (
          <div className="card p-4 text-sm">
            <p className="font-semibold text-navy">لا يوجد اشتراك نشط حاليًا.</p>
            <p className="mt-1 leading-7 text-muted">
              تصفّح الباقات، وأرسل طلب الاشتراك من صفحة الباقات. بعد موافقة المهندس تُفتح لك
              الدروس والاختبارات هنا تلقائيًا.
            </p>
            <Link href="/pricing" className="btn-navy mt-3 text-sm">
              عرض الباقات
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="card p-4">
                <div className="text-2xl font-bold">
                  {access.lessonSlugs.length} من {totalLessons}
                </div>
                <div className="text-sm text-muted">دروس مفتوحة</div>
              </div>
              <div className="card p-4">
                <div className="text-2xl font-bold">{access.quizSlugs.length}</div>
                <div className="text-sm text-muted">اختبارات مفتوحة</div>
              </div>
              <div className="card p-4">
                <div className="text-sm font-medium">اشتراكك سارٍ حتى</div>
                <div className="mt-1 text-ink">
                  {access.activeUntil ? formatDateAr(access.activeUntil) : "—"}
                </div>
                <div className="text-xs text-muted">
                  متبقٍ {access.activeUntil ? daysLeft(access.activeUntil) : 0} يوم
                </div>
              </div>
            </div>
            <ul className="space-y-2">
              {access.subscriptions.map((s) => (
                <li
                  key={s._id}
                  className="card flex flex-wrap items-center justify-between gap-2 p-3 text-sm"
                >
                  <span className="font-semibold text-navy">{s.title}</span>
                  <span className="text-xs text-muted">
                    ينتهي {formatDateAr(s.expiresAt)} · {formatEGP(s.price)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">نتائج الاختبارات</h2>
          <Link href="/exams" className="text-sm font-semibold text-navy-3 hover:underline">
            الاختبار الشامل
          </Link>
        </div>
        {recentAttempts.length === 0 ? (
          <p className="card p-4 text-sm text-muted">
            لم تُكمل أي اختبار بعد. حل أسئلة «اختبر نفسك» في أي درس، أو جرّب الاختبار الشامل،
            وتُحفظ نتيجتك هنا تلقائيًا.
          </p>
        ) : (
          <ul className="space-y-2">
            {recentAttempts.map((a) => (
              <li
                key={a._id}
                className="card flex flex-wrap items-center justify-between gap-2 p-3 text-sm"
              >
                <span className="font-semibold text-navy">
                  {a.lessonSlug === "exam"
                    ? "الاختبار الشامل"
                    : `${a.lessonSlug} — ${LESSON_TITLE.get(a.lessonSlug) ?? "درس"}`}
                </span>
                <span className="flex items-center gap-3 text-xs text-muted">
                  <span className="rounded-full bg-cream px-2.5 py-0.5 font-bold text-navy">
                    {a.correct} / {a.total}
                  </span>
                  <span>{formatDateAr(a.createdAt)}</span>
                  <Link
                    href={a.lessonSlug === "exam" ? "/exams" : `/lessons/${a.lessonSlug}`}
                    className="font-semibold text-navy-3 hover:underline"
                  >
                    {a.lessonSlug === "exam" ? "اختبار جديد" : "إعادة المحاولة"}
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">بيانات الحساب</h2>
          {!showProfileForm ? (
            <button
              type="button"
              className="text-sm font-semibold text-navy-3 hover:underline"
              onClick={() => setProfileOpen(true)}
            >
              تعديل
            </button>
          ) : null}
        </div>
        {showProfileForm ? (
          <ProfileForm
            initialName={me.name ?? ""}
            initialPhone={me.phone ?? ""}
            onSave={completeProfile}
            onDone={() => setProfileOpen(false)}
          />
        ) : (
          <p className="text-sm text-muted">
            الاسم: {me.name ?? "—"} · اسم المستخدم: {me.username ?? "—"}
          </p>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">كلمة السر</h2>
          {!passwordOpen ? (
            <button
              type="button"
              className="text-sm font-semibold text-navy-3 hover:underline"
              onClick={() => setPasswordOpen(true)}
            >
              تغيير كلمة السر
            </button>
          ) : null}
        </div>
        {passwordOpen ? (
          <ChangePasswordForm />
        ) : (
          <p className="text-sm text-muted">
            يمكنك تغيير كلمة السر في أي وقت — اكتب الحالية ثم الجديدة.
          </p>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">دروسي وتقدّمي</h2>
        <div className="space-y-4">
          {UNITS.map((u) => (
            <div key={u.unit} className="card p-4">
              <div className="mb-2 text-sm font-semibold">
                الوحدة {u.unit}: {u.titleAr}
              </div>
              <ul className="space-y-2">
                {u.lessons.map((l) => {
                  const done = Boolean(doneMap.get(l.code));
                  const open =
                    !access.paywallEnabled ||
                    access.admin ||
                    access.lessonSlugs.includes(l.code);
                  const quizOpen =
                    !access.paywallEnabled ||
                    access.admin ||
                    access.quizSlugs.includes(l.code);
                  return (
                    <li key={l.code} className="flex flex-wrap items-center gap-3 text-sm">
                      <input
                        type="checkbox"
                        id={`lesson-${l.code}`}
                        checked={done}
                        disabled={!open}
                        onChange={() => markDone({ lessonSlug: l.code, done: !done })}
                        className="h-4 w-4 accent-[#0a1d37] disabled:opacity-40"
                      />
                      <label
                        htmlFor={`lesson-${l.code}`}
                        className={"flex-1 " + (open ? "" : "text-muted")}
                      >
                        {l.code} — {l.titleAr}
                      </label>
                      {!open ? (
                        <span className="rounded-full bg-cream px-2 py-0.5 text-[11px] font-bold text-muted">
                          مغلق
                        </span>
                      ) : quizOpen ? (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                          الدرس والاختبار
                        </span>
                      ) : (
                        <span className="rounded-full bg-cream px-2 py-0.5 text-[11px] font-bold text-navy">
                          الدرس فقط
                        </span>
                      )}
                      <Link
                        href={open ? `/lessons/${l.code}` : "/pricing"}
                        className="font-semibold text-navy-3 hover:underline"
                      >
                        {open ? "فتح الدرس" : "الاشتراك لفتحه"}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
