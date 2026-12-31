"use client";

import { ReactNode, useState } from "react";

export type LessonTab = {
  id: string;
  label: string;
  badge?: string;
  content: ReactNode;
};

export function LessonTabs({ tabs }: { tabs: LessonTab[] }) {
  const [active, setActive] = useState(tabs[0]?.id ?? "");
  const current = tabs.find((t) => t.id === active) ?? tabs[0];
  return (
    <div>
      <div role="tablist" aria-label="محتوى الدرس" className="mb-5 flex flex-wrap gap-2 border-b border-line">
        {tabs.map((t) => {
          const on = t.id === current?.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setActive(t.id)}
              className={
                "-mb-px inline-flex items-center gap-2 rounded-t-xl border-b-2 px-4 py-2.5 text-sm font-bold transition-colors " +
                (on
                  ? "border-gold bg-white text-navy"
                  : "border-transparent text-muted hover:text-navy")
              }
            >
              {t.label}
              {t.badge ? (
                <span className="rounded-full bg-cream px-2 py-0.5 text-[11px] font-semibold text-muted">
                  {t.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <div role="tabpanel">{current?.content}</div>
    </div>
  );
}
