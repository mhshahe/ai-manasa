"use client";

import type { AuditRow } from "./types";

function formatDateTime(ts: number): string {
  return new Intl.DateTimeFormat("ar-EG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ts));
}

// سجل العمليات الإدارية: من فعل ماذا ومتى (آخر 120 عملية).
export function AuditPanel({ rows }: { rows: AuditRow[] }) {
  return (
    <div>
      <p className="mb-3 text-sm text-muted">
        سجل بكل العمليات الإدارية: الباقات، الاشتراكات، طلبات الاشتراك، الحسابات، والإعدادات —
        لعرض آخر {rows.length} عملية.
      </p>
      {rows.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted">
          لا توجد عمليات مسجَّلة بعد.
        </div>
      ) : (
        <div className="overflow-x-auto card">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-muted">
              <tr>
                <th className="px-3 py-2 text-right">الوقت</th>
                <th className="px-3 py-2 text-right">المدير</th>
                <th className="px-3 py-2 text-right">العملية</th>
                <th className="px-3 py-2 text-right">التفاصيل</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r._id} className="border-t align-top">
                  <td className="whitespace-nowrap px-3 py-2 text-xs text-muted">
                    {formatDateTime(r.createdAt)}
                  </td>
                  <td className="px-3 py-2">{r.adminName ?? "—"}</td>
                  <td className="whitespace-nowrap px-3 py-2 font-semibold text-navy">
                    {r.action}
                  </td>
                  <td className="px-3 py-2 text-xs leading-6 text-muted">{r.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-muted">
        ملاحظة: التواريخ تُعرض بصيغة اليوم/الشهر/السنة. آخر تحديث للسجل يظهر بعد كل عملية جديدة.
      </p>
    </div>
  );
}
