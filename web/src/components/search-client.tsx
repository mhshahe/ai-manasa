"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type SearchItem = {
  kind: "lesson" | "term";
  title: string;
  sub: string;
  href: string;
  text: string;
};

function norm(s: string): string {
  return s
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .toLowerCase();
}

export function SearchClient({ items }: { items: SearchItem[] }) {
  const [q, setQ] = useState("");

  const indexed = useMemo(
    () => items.map((it) => ({ ...it, hay: norm(`${it.title} ${it.sub} ${it.text}`) })),
    [items],
  );

  const words = norm(q)
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2);

  const results = useMemo(() => {
    if (words.length === 0) return [];
    const out: typeof indexed = [];
    for (const it of indexed) {
      if (words.every((w) => it.hay.includes(w))) out.push(it);
      if (out.length >= 60) break;
    }
    return out;
  }, [indexed, words]);

  const lessons = results.filter((r) => r.kind === "lesson");
  const terms = results.filter((r) => r.kind === "term");

  return (
    <div>
      <div className="card mb-6 p-4 sm:p-5">
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold text-navy">كلمة البحث</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="مثال: الذكاء الاصطناعي، الخوارزمية، Moore…"
            className="field"
            autoFocus
          />
        </label>
        {words.length === 0 ? (
          <p className="mt-3 text-xs text-muted">
            اكتب كلمة من حرفين على الأقل. البحث يشمل {items.filter((i) => i.kind === "lesson").length}{" "}
            درسًا و{items.filter((i) => i.kind === "term").length} مصطلحًا.
          </p>
        ) : (
          <p className="mt-3 text-xs text-muted">
            نتائج البحث: {results.length} ({lessons.length} درسًا · {terms.length} مصطلحًا)
            {results.length >= 60 ? " — تظهر أول 60 نتيجة، جرّب كلمات أدق." : ""}
          </p>
        )}
      </div>

      {words.length > 0 && results.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted">
          لا توجد نتائج مطابقة. جرّب كلمة أقصر أو مرادفًا آخر.
        </div>
      ) : null}

      {lessons.length > 0 ? (
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-extrabold text-navy">الدروس</h2>
          <ul className="space-y-2">
            {lessons.map((r) => (
              <li key={r.href}>
                <Link href={r.href} className="card block p-4 transition hover:border-gold">
                  <div className="font-extrabold text-navy">{r.title}</div>
                  <div className="mt-0.5 text-xs text-muted">{r.sub}</div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {terms.length > 0 ? (
        <section>
          <h2 className="mb-3 text-sm font-extrabold text-navy">المصطلحات</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {terms.map((r) => (
              <TermResult key={`${r.title}-${r.sub}`} item={r} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function TermResult({ item }: { item: SearchItem }) {
  return (
    <Link href={item.href} className="card block p-4 transition hover:border-gold">
      <div className="font-extrabold text-navy">{item.title}</div>
      <div className="mt-0.5 text-xs text-muted">{item.sub}</div>
      <p className="mt-1.5 line-clamp-2 text-xs leading-6 text-muted">{item.text}</p>
    </Link>
  );
}
