"use client";

import { useEffect, useState } from "react";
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
import { PlansPanel } from "@/components/admin/plans-panel";
import { SettingsPanel } from "@/components/admin/settings-panel";
import { SubscriptionsPanel } from "@/components/admin/subscriptions-panel";
import { RequestsPanel } from "@/components/admin/requests-panel";
import { StudentsPanel } from "@/components/admin/students-panel";
import { AuditPanel } from "@/components/admin/audit-panel";
import { AnalyticsPanel } from "@/components/admin/analytics-panel";
import { DiscountsPanel } from "@/components/admin/discounts-panel";
import { AlertsPanel } from "@/components/admin/alerts-panel";
import { EmbedsPanel } from "@/components/admin/embeds-panel";
import type { Overview } from "@/components/admin/types";

export default function AdminPage() {
  if (!CONVEX_CONFIGURED) return <SetupNotice />;
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <AuthLoading>
        <p className="text-muted">جارٍ التحميل…</p>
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
  return <p className="text-muted">جارٍ التحويل إلى صفحة الدخول…</p>;
}

type Tab =
  | "requests"
  | "subscriptions"
  | "analytics"
  | "alerts"
  | "plans"
  | "discounts"
  | "students"
  | "embeds"
  | "audit"
  | "settings";

function AdminDashboard() {
  const me = useQuery(api.users.me);

  if (me === undefined) {
    return <p className="text-muted">جارٍ التحميل…</p>;
  }
  if (!me || me.role !== "admin") {
    return (
      <div>
        <h1 className="mb-2 text-2xl font-bold">لوحة المدير</h1>
        <p className="text-muted">هذه الصفحة مخصَّصة للمدير فقط.</p>
      </div>
    );
  }
  return <AdminPanel />;
}

function AdminPanel() {
  const overview = useQuery(api.billing.adminOverview);
  const alerts = useQuery(api.alerts.adminAlerts);
  const [tab, setTab] = useState<Tab>("requests");
  const [now] = useState(() => Date.now());

  if (overview === undefined) {
    return <p className="text-muted">جارٍ التحميل…</p>;
  }
  const data = overview as Overview;

  const tabs: { id: Tab; label: string; badge?: number }[] = [
    { id: "requests", label: "طلبات الاشتراك", badge: data.stats.pendingRequests },
    { id: "subscriptions", label: "الاشتراكات والمالية" },
    { id: "alerts", label: "التنبيهات", badge: alerts?.expiring.length ?? 0 },
    { id: "analytics", label: "إحصائيات الاستخدام" },
    { id: "plans", label: "الباقات والأسعار" },
    { id: "discounts", label: "أكواد الخصم" },
    { id: "students", label: "الطلاب", badge: data.stats.pendingResets },
    { id: "embeds", label: "محتوى إضافي (HTML)" },
    { id: "audit", label: "سجل العمليات" },
    { id: "settings", label: "الإعدادات" },
  ];

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">لوحة المدير</h1>
      <p className="mb-5 text-sm text-muted">
        إدارة طلبات الاشتراك والاشتراكات المالية والباقات وصلاحيات الطلاب
      </p>

      <section className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card p-3">
          <div className="text-xl font-extrabold text-amber-700">{data.stats.pendingRequests}</div>
          <div className="text-xs text-muted">طلبات اشتراك بانتظار المراجعة</div>
        </div>
        <div className="card p-3">
          <div className="text-xl font-extrabold text-navy">{data.students.length}</div>
          <div className="text-xs text-muted">الحسابات المسجَّلة</div>
        </div>
        <div className="card p-3">
          <div className="text-xl font-extrabold text-navy">
            {data.subscriptions.filter((s) => s.expiresAt > now).length}
          </div>
          <div className="text-xs text-muted">اشتراكات نشطة</div>
        </div>
        <div className="card p-3">
          <div className="text-xl font-extrabold text-navy">{data.stats.attempts}</div>
          <div className="text-xs text-muted">نتائج اختبارات محفوظة</div>
        </div>
      </section>

      {!data.settings.paywallEnabled ? (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-900">
          <span>
            <span className="font-extrabold">النظام المدفوع متوقف حاليًا:</span> كل الدروس
            والاختبارات مفتوحة للجميع. أنشئ الباقات ثم فعّله من الإعدادات.
          </span>
          <button
            type="button"
            onClick={() => setTab("settings")}
            className="rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
          >
            الذهاب إلى الإعدادات
          </button>
        </div>
      ) : null}

      <div
        role="tablist"
        aria-label="أقسام لوحة المدير"
        className="mb-6 flex flex-wrap gap-2 border-b border-line"
      >
        {tabs.map((t) => {
          const on = t.id === tab;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setTab(t.id)}
              className={
                "-mb-px inline-flex items-center gap-1.5 rounded-t-xl border-b-2 px-4 py-2.5 text-sm font-bold transition-colors " +
                (on
                  ? "border-gold bg-white text-navy"
                  : "border-transparent text-muted hover:text-navy")
              }
            >
              {t.label}
              {t.badge && t.badge > 0 ? (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-800">
                  {t.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {tab === "requests" ? <RequestsPanel requests={data.requests} /> : null}
      {tab === "subscriptions" ? <SubscriptionsPanel overview={data} /> : null}
      {tab === "alerts" ? <AlertsPanel /> : null}
      {tab === "analytics" ? <AnalyticsPanel /> : null}
      {tab === "plans" ? <PlansPanel plans={data.plans} /> : null}
      {tab === "discounts" ? <DiscountsPanel overview={data} /> : null}
      {tab === "students" ? <StudentsPanel overview={data} /> : null}
      {tab === "embeds" ? <EmbedsPanel /> : null}
      {tab === "audit" ? <AuditPanel rows={data.auditLog} /> : null}
      {tab === "settings" ? (
        <>
          <p className="mb-4 text-sm text-muted">
            تحكم هنا في المجاني للجميع وفي تشغيل النظام المدفوع.
          </p>
          <SettingsPanel settings={data.settings} />
        </>
      ) : null}
    </div>
  );
}
