"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useConvexAuth } from "convex/react";
import { useAuthToken } from "@convex-dev/auth/react";
import { CONVEX_CONFIGURED } from "@/lib/convex-ready";

// البحث الذكي: يستعلم /api/search (الخادم يفحص صلاحية الدروس ويرسل المقتطفات المسموحة فقط).

type Results = {
  lessons: { code: string; title: string; sub: string; snippet: string }[];
  pages: { code: string; pageNo: number; title: string; unit: number; snippet: string }[];
  terms: { ar: string; en: string; lesson: string; unit: number; mean: string }[];
};

export function SearchClient() {
  if (!CONVEX_CONFIGURED) return <SearchView token={null} />;
  return <ConnectedSearch />;
}

function ConnectedSearch() {
  const token = useAuthToken();
  const { isLoading } = useConvexAuth();
  if (isLoading) {
    return <div className="card p-8 text-center text-sm text-muted">جارٍ التحميل…</div>;
  }
  return <SearchView token={token ?? null} />;
}

function SearchView({ token }: { token: string | null }) {
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Results | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const query = q.trim();
  const tooShort = query.length < 2;

  useEffect(() => {
    if (query.length < 2) return;
    let alive = true;
    const t = window.setTimeout(() => {
      if (!alive) return;
      setBusy(true);
      setError(false);
      const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
      fetch(`/api/search?q=${encodeURIComponent(query)}`, { headers, cache: "no-store" })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error("http"))))
        .then((json: Results) => {
          if (!alive) return;
          setRes(json);
          setBusy(false);
        })
        .catch(() => {
          if (!alive) return;
          setError(true);
          setBusy(false);
        });
    }, 350);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [query, token]);

  const total = res ? res.lessons.length + res.pages.length + res.terms.length : 0;

  return (
    <div>
      <div className="card mb-6 p-4 sm:p-5">
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold text-navy">كلمة البحث</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="مثال: طرق جمع البيانات، قانون مور، الخوارزمية…"
            className="field"
            autoFocus
          />
        </label>
        {tooShort ? (
          <p className="mt-3 text-xs text-muted">
            اكتب كلمتين على الأقل. البحث يشمل نص الدروس المتاحة لك وفصول الشرح التفاعلي
            وقاموس المصطلحات.
          </p>
        ) : busy ? (
          <p className="mt-3 text-xs text-muted">جارٍ البحث…</p>
        ) : res ? (
          <p className="mt-3 text-xs text-muted">
            النتائج: {total} ({res.lessons.length} درسًا · {res.pages.length} فصل شرح ·{" "}
            {res.terms.length} مصطلحًا) — من المحتوى المتاح لك فقط.
          </p>
        ) : null}
      </div>

      {error ? (
        <div className="card p-8 text-center text-sm text-muted">
          تعذّر البحث الآن. تأكد من الاتصال بالإنترنت وحاول مرة أخرى.
        </div>
      ) : null}

      {!tooShort && !busy && res && total === 0 ? (
        <div className="card p-8 text-center text-sm text-muted">
          لا توجد نتائج مطابقة. جرّب كلمات أقل أو مرادفًا آخر.
        </div>
      ) : null}

      {res && res.lessons.length > 0 ? (
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-extrabold text-navy">أفضل مقتطفات الشرح</h2>
          <ul className="space-y-2">
            {res.lessons.map((r) => (
              <li key={r.code}>
                <Link href={`/lessons/${r.code}`} className="card block p-4 transition hover:border-gold">
                  <div className="font-extrabold text-navy">{r.title}</div>
                  <div className="mt-0.5 text-xs text-muted">{r.sub}</div>
                  <p className="mt-2 text-sm leading-7 text-ink">{r.snippet}</p>
                  <span className="mt-2 inline-block text-xs font-bold text-navy-3">
                    افتح الدرس ←
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {res && res.pages.length > 0 ? (
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-extrabold text-navy">فصول الشرح التفاعلي</h2>
          <ul className="space-y-2">
            {res.pages.map((r) => (
              <li key={`${r.code}-${r.pageNo}`}>
                <Link href={`/lessons/${r.code}`} className="card block p-4 transition hover:border-gold">
                  <div className="font-extrabold text-navy">
                    فصل {r.pageNo}: {r.title}
                  </div>
                  <div className="mt-0.5 text-xs text-muted">
                    الدرس {r.code} · الوحدة {r.unit}
                  </div>
                  <p className="mt-2 text-sm leading-7 text-ink">{r.snippet}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {res && res.terms.length > 0 ? (
        <section>
          <h2 className="mb-3 text-sm font-extrabold text-navy">المصطلحات</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {res.terms.map((r) => (
              <Link
                key={`${r.lesson}-${r.ar}`}
                href="/glossary"
                className="card block p-4 transition hover:border-gold"
              >
                <div className="font-extrabold text-navy">{r.ar}</div>
                <div dir="ltr" className="mt-0.5 text-start text-xs font-semibold text-[#a1741f]">
                  {r.en}
                </div>
                <div className="mt-0.5 text-xs text-muted">
                  الدرس {r.lesson} · الوحدة {r.unit}
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs leading-6 text-muted">{r.mean}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
