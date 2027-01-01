"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { OfflineRecord } from "@/components/lesson-viewer";

// صفحة التنزيلات: دروس نزّلها الطالب لسماعها دون اتصال (الصوت مخزَّن في المتصفح).
const DOWNLOADS_KEY = "manasa-downloads";

export default function DownloadsPage() {
  const [store, setStore] = useState<Record<string, OfflineRecord> | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(DOWNLOADS_KEY);
        setStore(raw ? (JSON.parse(raw) as Record<string, OfflineRecord>) : {});
      } catch {
        setStore({});
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  const remove = async (key: string) => {
    if (!store) return;
    const rec = store[key];
    const next = { ...store };
    delete next[key];
    try {
      window.localStorage.setItem(DOWNLOADS_KEY, JSON.stringify(next));
      if (rec && typeof caches !== "undefined") {
        const cache = await caches.open("manasa-audio-v1");
        await Promise.all(rec.pages.map((p) => cache.delete(p.audio)));
      }
    } catch {
      // تجاهل أخطاء التخزين المحلي.
    }
    setStore(next);
  };

  const records = store ? Object.entries(store).sort((a, b) => b[1].savedAt - a[1].savedAt) : [];

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <header className="mb-6">
        <span className="text-xs font-extrabold text-gold">الاستماع دون اتصال</span>
        <h1 className="mt-1 text-3xl font-extrabold text-navy">التنزيلات</h1>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
          الدروس التي نزّلت صوتها من «الشرح التفاعلي المسموع» تظهر هنا ويمكنك سماعها بدون
          إنترنت. افتح هذه الصفحة مرة واحدة وأنت متصل حتى تعمل دون اتصال لاحقًا.
        </p>
      </header>

      {store === null ? (
        <div className="card p-8 text-center text-sm text-muted">جارٍ التحميل…</div>
      ) : records.length === 0 ? (
        <div className="card p-8 text-center text-sm leading-7 text-muted">
          لا توجد دروس محمَّلة بعد. افتح أي درس واذهب إلى تبويب «الشرح التفاعلي المسموع» ثم
          اضغط «تنزيل صوت الدرس» لتسمعه لاحقًا دون اتصال.
          <div className="mt-4">
            <Link href="/units" className="btn-navy text-sm">
              اذهب إلى الوحدات
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {records.map(([key, rec]) => (
            <article key={key} className="card p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-navy">
                    الدرس {rec.code} — {rec.title}
                  </h2>
                  <p className="text-xs text-muted">
                    {rec.pages.length} تسجيلًا · {rec.lang === "en" ? "English" : "عربي"}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <Link
                    href={`/lessons/${rec.code}`}
                    className="rounded-lg border border-line bg-white px-3 py-1.5 font-bold text-navy hover:bg-cream"
                  >
                    صفحة الدرس
                  </Link>
                  <button
                    type="button"
                    onClick={() => void remove(key)}
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 font-bold text-red-700 hover:bg-red-100"
                  >
                    حذف التنزيل
                  </button>
                </div>
              </div>
              <ul className="mt-4 space-y-3">
                {rec.pages.map((p) => (
                  <li key={`${key}-${p.no}`} className="rounded-xl border border-line bg-[#fdfcf9] p-3">
                    <div className="mb-2 text-xs font-bold text-navy">
                      صفحة {p.no}: {p.title}
                    </div>
                    <audio controls preload="metadata" src={p.audio} className="w-full" />
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
