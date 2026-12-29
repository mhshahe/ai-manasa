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

export default function StudentPage() {
  if (!CONVEX_CONFIGURED) return <SetupNotice />;
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <AuthLoading>
        <p className="text-slate-600">جارٍ التحميل…</p>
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
  return <p className="text-slate-600">جارٍ التحويل إلى صفحة الدخول…</p>;
}

type ProgressRow = { lessonSlug: string; done: boolean; updatedAt: number };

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
    <form
      onSubmit={onSubmit}
      className="grid gap-3 rounded-lg border bg-white p-4 sm:grid-cols-2"
    >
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
        <p role="alert" className="text-sm text-slate-700 sm:col-span-2">
          {msg}
        </p>
      ) : null}
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-60"
        >
          {saving ? "جارٍ الحفظ…" : "حفظ البيانات"}
        </button>
      </div>
    </form>
  );
}
type Me = {
  name?: string;
  username?: string;
  phone?: string;
  email?: string;
  role: "student" | "admin";
} | null;

function StudentDashboard() {
  const router = useRouter();
  const { signOut } = useAuthActions();
  const me: Me | undefined = useQuery(api.users.me);
  const progress: ProgressRow[] | undefined = useQuery(api.progress.listProgress);
  const markDone = useMutation(api.progress.markDone);
  const completeProfile = useMutation(api.users.completeProfile);

  const [profileOpen, setProfileOpen] = useState(false);

  if (me === undefined || progress === undefined) {
    return <p className="text-slate-600">جارٍ التحميل…</p>;
  }
  if (me === null) {
    return <p className="text-slate-600">لم يتم العثور على بيانات الحساب.</p>;
  }

  const doneMap = new Map<string, boolean>(
    progress.map((p) => [p.lessonSlug, p.done]),
  );
  const totalLessons = UNITS.reduce((a, u) => a + u.lessons.length, 0);
  const totalDone = UNITS.reduce(
    (a, u) => a + u.lessons.filter((l) => doneMap.get(l.code)).length,
    0,
  );
  const needProfile = !me.phone || !me.name;
  const showProfileForm = needProfile || profileOpen;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">لوحة الطالب</h1>
          <p className="mt-1 text-sm text-slate-600">
            مرحبًا {me.name ?? "طالب"} — {me.username ? `@${me.username}` : "—"}
          </p>
        </div>
        <button
          type="button"
          className="rounded border px-3 py-1.5 text-sm"
          onClick={async () => {
            await signOut();
            router.replace("/");
            router.refresh();
          }}
        >
          تسجيل الخروج
        </button>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border bg-white p-4">
          <div className="text-2xl font-bold">
            {totalDone} من {totalLessons}
          </div>
          <div className="text-sm text-slate-500">دروس مكتملة</div>
        </div>
        <div className="rounded-lg border bg-white p-4">
          <div className="text-sm font-medium">رقم التليفون</div>
          <div dir="ltr" className="mt-1 text-right text-slate-700">
            {me.phone ?? "غير مسجَّل"}
          </div>
        </div>
        <div className="rounded-lg border bg-white p-4">
          <div className="text-sm font-medium">البريد الإلكتروني</div>
          <div dir="ltr" className="mt-1 truncate text-right text-slate-700">
            {me.email ?? "غير مسجَّل"}
          </div>
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">بيانات الحساب</h2>
          {!showProfileForm ? (
            <button
              type="button"
              className="text-sm text-blue-600 hover:underline"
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
          <p className="text-sm text-slate-600">
            الاسم: {me.name ?? "—"} · اسم المستخدم: {me.username ?? "—"}
          </p>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">دروسي وتقدّمي</h2>
        <div className="space-y-4">
          {UNITS.map((u) => (
            <div key={u.unit} className="rounded-lg border bg-white p-4">
              <div className="mb-2 text-sm font-semibold">
                الوحدة {u.unit}: {u.titleAr}
              </div>
              <ul className="space-y-2">
                {u.lessons.map((l) => {
                  const done = Boolean(doneMap.get(l.code));
                  return (
                    <li key={l.code} className="flex items-center gap-3 text-sm">
                      <input
                        type="checkbox"
                        id={`lesson-${l.code}`}
                        checked={done}
                        onChange={() =>
                          markDone({ lessonSlug: l.code, done: !done })
                        }
                        className="h-4 w-4"
                      />
                      <label htmlFor={`lesson-${l.code}`} className="flex-1">
                        {l.code} — {l.titleAr}
                      </label>
                      <Link
                        href={`/lessons/${l.code}`}
                        className="text-blue-600 hover:underline"
                      >
                        فتح الدرس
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
