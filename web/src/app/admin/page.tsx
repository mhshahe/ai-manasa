"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  AuthLoading,
  Authenticated,
  Unauthenticated,
  useQuery,
} from "convex/react";
import { api } from "../../../convex/_generated/api";
import { CONVEX_CONFIGURED } from "@/lib/convex-ready";
import { SetupNotice } from "@/components/setup-notice";

export default function AdminPage() {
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
        <AdminDashboard />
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

type StudentRow = {
  _id: string;
  name: string | null;
  username: string | null;
  phone: string | null;
  email: string | null;
  role: "student" | "admin";
  createdAt: number | null;
};

function AdminDashboard() {
  const me = useQuery(api.users.me);
  const students: StudentRow[] | null | undefined = useQuery(
    api.users.listStudents,
  );

  if (me === undefined || students === undefined) {
    return <p className="text-slate-600">جارٍ التحميل…</p>;
  }
  if (!me || me.role !== "admin" || students === null) {
    return (
      <div>
        <h1 className="mb-2 text-2xl font-bold">لوحة المدير</h1>
        <p className="text-slate-600">هذه الصفحة مخصَّصة للمدير فقط.</p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">لوحة المدير</h1>
      <p className="mb-6 text-sm text-slate-600">
        عدد الحسابات: {students.length}
      </p>

      <div className="overflow-x-auto rounded-lg border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-2 text-right">الاسم</th>
              <th className="px-3 py-2 text-right">اسم المستخدم</th>
              <th className="px-3 py-2 text-right">التليفون</th>
              <th className="px-3 py-2 text-right">البريد</th>
              <th className="px-3 py-2 text-right">الدور</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s._id} className="border-t">
                <td className="px-3 py-2">{s.name ?? "—"}</td>
                <td dir="ltr" className="px-3 py-2 text-right">
                  {s.username ?? "—"}
                </td>
                <td dir="ltr" className="px-3 py-2 text-right">
                  {s.phone ?? "—"}
                </td>
                <td dir="ltr" className="px-3 py-2 text-right">
                  {s.email ?? "—"}
                </td>
                <td className="px-3 py-2">{s.role === "admin" ? "مدير" : "طالب"}</td>
              </tr>
            ))}
            {students.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-slate-500">
                  لا توجد حسابات بعد.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-xs text-slate-500">
        لتعيين مدير: افتح لوحة Convex ← Data ← جدول users ← عدّل الحقل role إلى
        admin.
      </p>
    </div>
  );
}
