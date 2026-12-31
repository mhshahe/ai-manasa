"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useAuthToken } from "@convex-dev/auth/react";
import { api } from "../../convex/_generated/api";
import { CONVEX_CONFIGURED } from "@/lib/convex-ready";
import type { InteractivePage } from "@/generated/lessons";

function fmtTime(t: number) {
  if (!isFinite(t) || t < 0) t = 0;
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <path d="M8 5.5v13l11-6.5z" />
    </svg>
  );
}
function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <rect x="6" y="5" width="4" height="14" rx="1" />
      <rect x="14" y="5" width="4" height="14" rx="1" />
    </svg>
  );
}
function Chevron({ dir }: { dir: "prev" | "next" }) {
  // RTL: "next" points left, "prev" points right
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {dir === "next" ? <path d="M15 6l-6 6 6 6" /> : <path d="M9 6l6 6-6 6" />}
    </svg>
  );
}

type ViewerProps = {
  pages: InteractivePage[];
  token: string | null;
  // آخر صفحة محفوظة للطالب (undefined = لم تُحمَّل بعد، null = لا يوجد حفظ).
  resumePage?: number | null;
  onPageChange?: (page: number) => void;
};

// يعرض الشرح التفاعلي المسموع. عند وجود جلسة: يجلب رمزها لإرفاقه بروابط
// الصور والصوت (ليتحقق الخادم من الصلاحية)، ويستكمل من آخر صفحة وصل إليها الطالب.
export function LessonViewer({ pages, code }: { pages: InteractivePage[]; code: string }) {
  if (!CONVEX_CONFIGURED) {
    return <Viewer pages={pages} token={null} />;
  }
  return <ConnectedViewer pages={pages} code={code} />;
}

function ConnectedViewer({ pages, code }: { pages: InteractivePage[]; code: string }) {
  const token = useAuthToken();
  const { isAuthenticated } = useConvexAuth();
  const saved = useQuery(
    api.progress.getLastPage,
    isAuthenticated ? { lessonSlug: code } : "skip",
  );
  const setLastPage = useMutation(api.progress.setLastPage);
  return (
    <Viewer
      pages={pages}
      token={token ?? null}
      resumePage={isAuthenticated ? saved : undefined}
      onPageChange={
        isAuthenticated
          ? (page) => {
              void setLastPage({ lessonSlug: code, page });
            }
          : undefined
      }
    />
  );
}

function Viewer({ pages, token, resumePage, onPageChange }: ViewerProps) {
  const [idx, setIdx] = useState(0);
  const [lang, setLang] = useState<"ar" | "en">("ar");
  const [showText, setShowText] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [activeCaption, setActiveCaption] = useState(-1);
  const [resumedFrom, setResumedFrom] = useState<number | null>(null);
  const wantPlay = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const resumeApplied = useRef(false);
  const pendingSeek = useRef<number | null>(null);
  const captionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // استكمال من آخر صفحة وصل إليها الطالب (مرة واحدة عند تحميل القيمة المحفوظة).
  useEffect(() => {
    if (resumeApplied.current || resumePage === undefined) return;
    resumeApplied.current = true;
    if (typeof resumePage === "number" && resumePage > 0 && resumePage < pages.length) {
      setIdx(resumePage);
      setResumedFrom(resumePage);
    }
  }, [resumePage, pages.length]);

  const page = pages[idx];
  const hasAr = pages.some((p) => p.audioAr);
  const hasEn = pages.some((p) => p.audioEn);
  const withToken = (u: string | undefined) =>
    u ? (u.startsWith("/learn/") && token ? `${u}?t=${encodeURIComponent(token)}` : u) : u;
  const audioSrc = withToken(lang === "ar" ? page.audioAr : page.audioEn);
  const imageSrc = withToken(page.image) ?? page.image;
  const textHtml = lang === "ar" ? page.arHtml : page.enHtml;
  // الترجمة المتزامنة (إن وُجدت توقيتات للصفحة باللغة المختارة).
  const captions = useMemo(
    () => (lang === "ar" ? page.captionsAr : page.captionsEn) ?? [],
    [lang, page],
  );
  const synced = captions.length > 0;
  const lessonHasSync = pages.some(
    (p) => (p.captionsAr?.length ?? 0) + (p.captionsEn?.length ?? 0) > 0,
  );
  const headingsHtml = synced ? (textHtml?.match(/<h3[\s\S]*?<\/h3>/g) ?? []).join("") : "";
  const total = pages.length;

  // إبراز السطر الجاري مع الصوت.
  useEffect(() => {
    if (!playing || captions.length === 0) return;
    let raf = 0;
    const tick = () => {
      const a = audioRef.current;
      if (a) {
        const t = a.currentTime;
        let active = -1;
        for (let i = 0; i < captions.length; i++) {
          const c = captions[i];
          if (t >= c.start - 0.05 && t <= c.end + 0.15) {
            active = i;
            break;
          }
        }
        setActiveCaption((prev) => (prev === active ? prev : active));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, captions]);

  // إبقاء السطر الجاري ظاهرًا داخل صندوق الترجمة.
  useEffect(() => {
    if (activeCaption < 0) return;
    captionRefs.current[activeCaption]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeCaption]);

  // الانتقال إلى سطر عند الضغط عليه وتشغيل الصوت منه.
  const playFrom = (i: number) => {
    const a = audioRef.current;
    const c = captions[i];
    if (!a || !c) return;
    wantPlay.current = true;
    setActiveCaption(i);
    if (a.readyState >= 1) {
      a.currentTime = c.start;
    } else {
      pendingSeek.current = c.start;
    }
    a.play().catch(() => {
      wantPlay.current = false;
      setPlaying(false);
    });
  };

  const goto = (next: number, keepPlaying: boolean) => {
    if (next < 0 || next >= total) return;
    wantPlay.current = keepPlaying;
    if (next !== idx) onPageChange?.(next);
    setActiveCaption(-1);
    setIdx(next);
  };

  useEffect(() => {
    const a = audioRef.current;
    if (!a || !audioSrc) {
      wantPlay.current = false;
      setPlaying(false);
      return;
    }
    if (wantPlay.current) {
      a.play().catch(() => setPlaying(false));
    }
  }, [idx, lang, audioSrc]);

  const onEnded = () => {
    let n = idx + 1;
    while (n < total && !(lang === "ar" ? pages[n].audioAr : pages[n].audioEn)) n++;
    if (n < total) {
      goto(n, true);
    } else {
      wantPlay.current = false;
      setPlaying(false);
    }
  };

  const togglePlay = () => {
    const a = audioRef.current;
    if (!a || !audioSrc) return;
    if (playing) {
      a.pause();
      wantPlay.current = false;
    } else {
      wantPlay.current = true;
      a.play().catch(() => {
        wantPlay.current = false;
        setPlaying(false);
      });
    }
  };

  const switchLang = (l: "ar" | "en") => {
    wantPlay.current = playing;
    setActiveCaption(-1);
    setLang(l);
  };

  return (
    <div className="card p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-navy">الشرح التفاعلي المسموع</h3>
          <p className="text-xs text-muted">
            {total} صفحة مصوّرة · تسجيل صوتي لكل صفحة (عربي / English) · {
              lessonHasSync ? "ترجمة نصية متزامنة مع الصوت" : "نص مكتوب لكل صفحة"
            }
          </p>
        </div>
        <span className="rounded-full bg-cream px-3 py-1 text-xs font-bold text-navy">
          الدرس {idx + 1 === total ? "اكتمل" : `صفحة ${idx + 1} من ${total}`}
        </span>
      </div>

      {resumedFrom !== null ? (
        <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900">
          تم استكمالك من حيث توقفت — الصفحة {resumedFrom + 1}.
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_270px]">
        <div className="min-w-0">
          <div className="mx-auto w-full max-w-[540px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageSrc}
              alt={page.title}
              width={1080}
              height={1350}
              className="w-full rounded-2xl border border-line bg-white shadow-[0_18px_40px_-24px_rgba(10,29,55,0.5)]"
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => goto(idx - 1, playing)}
              disabled={idx === 0}
              className="inline-flex items-center gap-1 rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold text-navy hover:bg-cream disabled:opacity-40"
            >
              <Chevron dir="prev" /> السابق
            </button>
            <button
              type="button"
              onClick={togglePlay}
              disabled={!audioSrc}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-[#d9a53b] to-[#f2ce7a] px-6 py-2.5 text-sm font-extrabold text-navy shadow-sm transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {playing ? <PauseIcon /> : <PlayIcon />}
              {playing ? "إيقاف مؤقت" : "استمع للشرح"}
            </button>
            <button
              type="button"
              onClick={() => goto(idx + 1, playing)}
              disabled={idx === total - 1}
              className="inline-flex items-center gap-1 rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold text-navy hover:bg-cream disabled:opacity-40"
            >
              التالي <Chevron dir="next" />
            </button>
          </div>
          {!audioSrc ? (
            <p className="mt-2 text-center text-xs text-muted">
              لا يوجد تسجيل صوتي لهذه الصفحة باللغة المختارة — يمكنك قراءة النص أو تغيير اللغة.
            </p>
          ) : null}

          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gold transition-all"
              style={{ width: `${((idx + 1) / total) * 100}%` }}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1 rounded-lg bg-cream p-1" role="group" aria-label="لغة الشرح">
              {hasAr ? (
                <button
                  type="button"
                  onClick={() => switchLang("ar")}
                  className={
                    "rounded-md px-3 py-1 font-bold " +
                    (lang === "ar" ? "bg-navy text-white" : "text-muted hover:text-navy")
                  }
                >
                  عربي
                </button>
              ) : null}
              {hasEn ? (
                <button
                  type="button"
                  onClick={() => switchLang("en")}
                  className={
                    "rounded-md px-3 py-1 font-bold " +
                    (lang === "en" ? "bg-navy text-white" : "text-muted hover:text-navy")
                  }
                >
                  English
                </button>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => setShowText((v) => !v)}
              className="rounded-lg border border-line bg-white px-3 py-1.5 font-semibold text-navy hover:bg-cream"
            >
              {showText ? "إخفاء النص" : "إظهار النص"}
            </button>
          </div>

          {showText ? (
            <div
              dir={lang === "en" ? "ltr" : "rtl"}
              lang={lang}
              className="lesson-prose lesson-prose-sm mt-4 max-h-[340px] overflow-y-auto rounded-xl border border-line bg-[#fdfcf9] p-4"
            >
              {synced ? (
                <div>
                  {headingsHtml ? (
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div dangerouslySetInnerHTML={{ __html: headingsHtml }} />
                      <span className="shrink-0 rounded-full bg-gold/20 px-2 py-0.5 text-[10px] font-bold text-navy">
                        ترجمة متزامنة مع الصوت
                      </span>
                    </div>
                  ) : null}
                  <ol className="list-none space-y-1.5 p-0">
                    {captions.map((c, i) => {
                      const active = i === activeCaption;
                      return (
                        <li key={i}>
                          <button
                            type="button"
                            ref={(el) => {
                              captionRefs.current[i] = el;
                            }}
                            onClick={() => playFrom(i)}
                            aria-current={active ? "true" : undefined}
                            className={
                              "flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-start text-sm leading-7 transition " +
                              (active
                                ? "border-gold bg-gold/15 font-bold text-navy"
                                : "border-transparent text-ink hover:bg-cream")
                            }
                          >
                            <span
                              dir="ltr"
                              className="mt-1 shrink-0 rounded bg-white/70 px-1 text-[10px] font-bold text-muted"
                            >
                              {fmtTime(c.start)}
                            </span>
                            <span className="min-w-0">{c.text}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                  <p className="mt-2 text-[11px] text-muted">
                    اضغط على أي سطر لسماع الشرح من بدايته.
                  </p>
                </div>
              ) : textHtml ? (
                <div dangerouslySetInnerHTML={{ __html: textHtml }} />
              ) : (
                <p className="text-muted">لا يوجد نص لهذه الصفحة باللغة المختارة.</p>
              )}
            </div>
          ) : null}

          {audioSrc ? (
            <audio
              key={`${idx}-${lang}`}
              ref={audioRef}
              src={audioSrc}
              preload="metadata"
              onEnded={onEnded}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onLoadedMetadata={(e) => {
                if (pendingSeek.current !== null) {
                  e.currentTarget.currentTime = pendingSeek.current;
                  pendingSeek.current = null;
                }
              }}
            />
          ) : null}
        </div>

        <aside className="min-w-0">
          <div className="mb-2 text-sm font-extrabold text-navy">صفحات الدرس</div>
          <div className="grid max-h-[420px] grid-cols-5 gap-1.5 overflow-y-auto pe-1 lg:max-h-[560px]">
            {pages.map((p, i) => {
              const active = i === idx;
              const hasAudio = Boolean(lang === "ar" ? p.audioAr : p.audioEn);
              return (
                <button
                  key={p.no}
                  type="button"
                  title={p.title}
                  onClick={() => goto(i, false)}
                  className={
                    "relative rounded-lg border py-2 text-xs font-bold transition " +
                    (active
                      ? "border-navy bg-navy text-white"
                      : "border-line bg-white text-navy hover:border-gold hover:bg-cream")
                  }
                >
                  {p.no}
                  {hasAudio ? (
                    <span
                      className={
                        "absolute end-1 top-1 h-1.5 w-1.5 rounded-full " +
                        (active ? "bg-gold-2" : "bg-gold")
                      }
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs leading-6 text-muted">
            الصفحات المعلَّمة بنقطة ذهبية لها تسجيل صوتي. اضغط على أي رقم للانتقال إلى صفحته، أو
            استخدم «التالي» للاستماع بالترتيب.
          </p>
        </aside>
      </div>
    </div>
  );
}
