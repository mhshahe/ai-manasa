"use client";

import { UNITS } from "@/lib/content";

// قائمة اختيار الدروس/الاختبارات (نفس القائمة تُستخدم للدروس وللاختبارات).
export function LessonPicker({
  label,
  hint,
  value,
  onChange,
  disabled,
}: {
  label: string;
  hint?: string;
  value: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
}) {
  const allCodes = UNITS.flatMap((u) => u.lessons.map((l) => l.code));
  const toggle = (code: string) =>
    onChange(
      value.includes(code) ? value.filter((c) => c !== code) : [...value, code],
    );

  return (
    <div className="rounded-xl border border-line bg-white p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-sm font-bold text-navy">{label}</div>
          {hint ? <div className="text-[11px] text-muted">{hint}</div> : null}
        </div>
        <div className="text-[11px] font-semibold text-muted">محدد: {value.length}</div>
      </div>
      <div className="space-y-3">
        {UNITS.map((u) => (
          <div key={u.unit}>
            <div className="mb-1 text-[11px] font-bold text-muted">
              الوحدة {u.unit}: {u.titleAr}
            </div>
            <div className="grid gap-1 sm:grid-cols-2">
              {u.lessons.map((l) => {
                const on = value.includes(l.code);
                return (
                  <label
                    key={l.code}
                    className={
                      "flex cursor-pointer items-start gap-2 rounded-lg border px-2 py-1.5 text-xs leading-6 " +
                      (on
                        ? "border-gold bg-cream"
                        : "border-line bg-white hover:bg-cream/60")
                    }
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      disabled={disabled}
                      onChange={() => toggle(l.code)}
                      className="mt-1.5 h-4 w-4 accent-[#0a1d37]"
                    />
                    <span>
                      <span className="font-bold text-navy">{l.code}</span> — {l.titleAr}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-4 text-xs font-semibold">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(allCodes)}
          className="text-navy-3 hover:underline disabled:opacity-40"
        >
          تحديد الكل ({allCodes.length})
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange([])}
          className="text-muted hover:underline disabled:opacity-40"
        >
          إلغاء الكل
        </button>
      </div>
    </div>
  );
}
