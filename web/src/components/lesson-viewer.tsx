"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useAuthToken } from "@convex-dev/auth/react";
import { api } from "../../convex/_generated/api";
import { CONVEX_CONFIGURED } from "@/lib/convex-ready";
import { nowMs } from "@/lib/format";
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

// خلفية علامة مائية خفيفة (اسم الطالب) لمنع تسريب المحتوى.
function watermarkStyle(text: string) {
  const safe = text.replace(/[<>&"'\\]/g, "").slice(0, 40) || "منصة المهندس محمد شاهين";
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='280' height='150'><text x='10' y='95' transform='rotate(-24 140 75)' font-size='13' font-weight='700' fill='rgba(10,29,55,0.75)' font-family='Cairo, Tahoma, sans-serif'>${safe}</text></svg>`;
  return {
    backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`,
    backgroundRepeat: "repeat",
  } as const;
}

const DOWNLOADS_KEY = "manasa-downloads";

export type OfflineRecord = {
  code: string;
  title: string;
  lang: "ar" | "en";
  pages: { no: number; title: string; audio: string }[];
  savedAt: number;
};

type ViewerProps = {
  pages: InteractivePage[];
  code: string;
  token: string | null;
  lessonTitle?: string;
  // اسم الطالب للعلامة المائية (أو اسم المنصة للزوار).
  watermark?: string;
  // آخر صفحة محفوظة للطالب (undefined = لم تُحمَّل بعد، null = لا يوجد حفظ).
  resumePage?: number | null;
  onPageChange?: (page: number) => void;
  // يُستدعى مرة واحدة لكل صفحة ولغة عند بدء تشغيل الصوت (لعدّاد الاستخدام).
  onAudioPlay?: () => void;
  // يُستدعى بمدة الاستماع بالثواني لصفحة معيّنة (لإحصائية مدة الاستماع).
  onListen?: (page: number, seconds: number) => void;
};

// يعرض الشرح التفاعلي المسموع. عند وجود جلسة: يجلب رمزها لإرفاقه بروابط
// الصور والصوت (ليتحقق الخادم من الصلاحية)، ويستكمل من آخر صفحة وصل إليها الطالب.
export function LessonViewer({
  pages,
  code,
  title,
}: {
  pages: InteractivePage[];
  code: string;
  title?: string;
}) {
  if (!CONVEX_CONFIGURED) {
    return <Viewer pages={pages} code={code} token={null} lessonTitle={title} />;
  }
  return <ConnectedViewer pages={pages} code={code} title={title} />;
}

function ConnectedViewer({
  pages,
  code,
  title,
}: {
  pages: InteractivePage[];
  code: string;
  title?: string;
}) {
  const token = useAuthToken();
  const { isAuthenticated } = useConvexAuth();
  const saved = useQuery(
    api.progress.getLastPage,
    isAuthenticated ? { lessonSlug: code } : "skip",
  );
  const me = useQuery(api.users.me, isAuthenticated ? {} : "skip");
  const setLastPage = useMutation(api.progress.setLastPage);
  const track = useMutation(api.analytics.track);
  const trackListen = useMutation(api.analytics.trackListen);
  const watermark =
    [me?.name, me?.phone].filter(Boolean).join(" · ") ||
    me?.username ||
    "منصة المهندس محمد شاهين";
  return (
    <Viewer
      pages={pages}
      code={code}
      token={token ?? null}
      lessonTitle={title ?? code}
      watermark={watermark}
      resumePage={isAuthenticated ? saved : undefined}
      onPageChange={
        isAuthenticated
          ? (page) => {
              void setLastPage({ lessonSlug: code, page });
            }
          : undefined
      }
      onAudioPlay={() => {
        void Promise.resolve(track({ type: "audio_play", lessonSlug: code })).catch(() => {});
      }}
      onListen={(page, seconds) => {
        void Promise.resolve(trackListen({ lessonSlug: code, page, seconds })).catch(() => {});
      }}
    />
  );
}

function Viewer({
  pages,
  code,
  token,
  lessonTitle,
  watermark,
  resumePage,
  onPageChange,
  onAudioPlay,
  onListen,
}: ViewerProps) {
  const [idx, setIdx] = useState(0);
  const [lang, setLang] = useState<"ar" | "en">("ar");
  const [showText, setShowText] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [activeCaption, setActiveCaption] = useState(-1);
  const [resumedFrom, setResumedFrom] = useState<number | null>(null);
  const [resumeAppliedState, setResumeAppliedState] = useState(false);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);
  const [rate, setRate] = useState(1);
  const [muted, setMuted] = useState(false);
  const wantPlay = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pendingSeek = useRef<number | null>(null);
  const [dl, setDl] = useState<"idle" | "busy" | "done" | "unsupported" | "error">("idle");
  const [dlCount, setDlCount] = useState(0);
  const captionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const trackedPlays = useRef<Set<string>>(new Set());
  const loadedAudioSrc = useRef("");
  const listenStart = useRef<number | null>(null);
  const pageRef = useRef(1);
  const onListenRef = useRef<((page: number, seconds: number) => void) | undefined>(undefined);

  const wmStyle = useMemo(
    () => watermarkStyle(watermark ?? "منصة المهندس محمد شاهين"),
    [watermark],
  );

  useEffect(() => {
    pageRef.current = idx + 1;
  }, [idx]);
  useEffect(() => {
    onListenRef.current = onListen;
  }, [onListen]);

  // إرسال مدة الاستماع المتراكمة (عند الإيقاف أو مغادرة الصفحة).
  const flushListen = useCallback(() => {
    const start = listenStart.current;
    listenStart.current = null;
    if (start === null) return;
    const sec = Math.round((performance.now() - start) / 1000);
    const cb = onListenRef.current;
    if (cb && sec >= 3) cb(pageRef.current, Math.min(600, sec));
  }, []);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") flushListen();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      flushListen();
    };
  }, [flushListen]);

  // تنزيل صوت الدرس للاستماع دون اتصال: يخزّن كل تسجيلات الدرس في ذاكرة المتصفح
  // (Cache Storage) ويحفظ بياناتها محليًا لصفحة /downloads.
  const downloadLesson = async () => {
    if (
      typeof navigator === "undefined" ||
      !("serviceWorker" in navigator) ||
      typeof caches === "undefined"
    ) {
      setDl("unsupported");
      return;
    }
    setDl("busy");
    setDlCount(0);
    try {
      // ننتظر عامل الخدمة مدة محدودة (لا يعمل في وضع التطوير فلا ننتظر للأبد).
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 3000)),
      ]);
      if (!reg) {
        setDl("unsupported");
        return;
      }
      const cache = await caches.open("manasa-audio-v1");
      const list: { no: number; title: string; audio: string }[] = [];
      let done = 0;
      for (const p of pages) {
        const raw = lang === "ar" ? p.audioAr : p.audioEn;
        if (!raw) continue;
        const url = withToken(raw) ?? raw;
        const res = await fetch(url);
        if (res.ok) {
          const path = raw.split("?")[0];
          await cache.put(new Request(new URL(path, window.location.origin).pathname), res.clone());
          list.push({ no: p.no, title: p.title, audio: path });
        }
        done += 1;
        setDlCount(done);
      }
      const store = JSON.parse(
        window.localStorage.getItem(DOWNLOADS_KEY) ?? "{}",
      ) as Record<string, OfflineRecord>;
      store[`${code}-${lang}`] = {
        code,
        title: lessonTitle ?? code,
        lang,
        pages: list,
        savedAt: nowMs(),
      };
      window.localStorage.setItem(DOWNLOADS_KEY, JSON.stringify(store));
      setDl(list.length > 0 ? "done" : "error");
    } catch {
      setDl("error");
    }
  };

  // استكمال من آخر صفحة وصل إليها الطالب (مرة واحدة عند تحميل القيمة المحفوظة).
  // تعديل الحالة أثناء التصيير (نمط React) لتجنب setState متزامن داخل effect.
  if (resumePage !== undefined && !resumeAppliedState) {
    setResumeAppliedState(true);
    if (typeof resumePage === "number" && resumePage > 0 && resumePage < pages.length) {
      setIdx(resumePage);
      setResumedFrom(resumePage);
    }
  }

  const page = pages[idx];
  const hasAr = pages.some((p) => p.audioAr);
  const hasEn = pages.some((p) => p.audioEn);
  const withToken = (u: string | undefined) =>
    u ? (u.startsWith("/learn/") && token ? `${u}?t=${encodeURIComponent(token)}` : u) : u;
  const audioSrc = withToken(lang === "ar" ? page.audioAr : page.audioEn);
  // رابط الصورة يُحسب لكل صفحة فقط — لا يتغير عند تجديد رمز الجلسة.
  const imageSrc = useMemo(
    () =>
      page.image.startsWith("/learn/") && token
        ? `${page.image}?t=${encodeURIComponent(token)}`
        : page.image,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [page],
  );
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

  // تطبيق السرعة والكتم على عنصر الصوت الحالي (يتغير العنصر عند تبديل الصفحة أو اللغة).
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    a.playbackRate = rate;
    a.muted = muted;
  }, [rate, muted, idx, lang]);

  // أدوات الصوت: تحريك موضع التشغيل، والتنقل خطوة 10 ثوانٍ.
  const seekTo = (t: number) => {
    const a = audioRef.current;
    if (!a) return;
    const max = isFinite(a.duration) && a.duration > 0 ? a.duration : dur;
    const target = Math.max(0, Math.min(max > 0 ? max : 0, t));
    if (a.readyState >= 1) a.currentTime = target;
    else pendingSeek.current = target;
    setCur(target);
  };
  const seekBy = (delta: number) => {
    const a = audioRef.current;
    if (!a) return;
    seekTo((a.readyState >= 1 ? a.currentTime : cur) + delta);
  };
  const pct = dur > 0 ? Math.min(100, Math.max(0, (cur / dur) * 100)) : 0;

  const goto = (next: number, keepPlaying: boolean) => {
    if (next < 0 || next >= total) return;
    flushListen();
    wantPlay.current = keepPlaying;
    if (next !== idx) onPageChange?.(next);
    setActiveCaption(-1);
    setCur(0);
    setDur(0);
    setDl("idle");
    setIdx(next);
  };

  useEffect(() => {
    const a = audioRef.current;
    if (!a || !audioSrc) {
      wantPlay.current = false;
      setPlaying(false);
      return;
    }
    // لا نعيد تحميل الصوت عند تجديد رمز الجلسة — فقط عند تغيير الصفحة أو اللغة
    // أو وصول رمز كان الرابط بدونه.
    const prev = loadedAudioSrc.current;
    const samePath = prev.split("?")[0] === audioSrc.split("?")[0];
    const gainedToken = !prev.includes("?t=") && audioSrc.includes("?t=");
    if (!samePath || gainedToken) {
      loadedAudioSrc.current = audioSrc;
      a.src = audioSrc;
    }
    if (wantPlay.current) {
      a.play().catch(() => setPlaying(false));
    }
  }, [idx, lang, audioSrc]);

  const onEnded = () => {
    flushListen();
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
    if (l === lang) return;
    flushListen();
    wantPlay.current = playing;
    setActiveCaption(-1);
    setCur(0);
    setDur(0);
    setDl("idle");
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
          <div className="relative mx-auto w-full max-w-[540px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageSrc}
              alt={page.title}
              width={1080}
              height={1350}
              draggable={false}
              className="w-full rounded-2xl border border-line bg-white shadow-[0_18px_40px_-24px_rgba(10,29,55,0.5)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 rounded-2xl opacity-[0.12]"
              style={wmStyle}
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

          {audioSrc ? (
            <div
              role="group"
              aria-label="أدوات تشغيل الصوت"
              className="mt-4 rounded-2xl border border-line bg-[#fdfcf9] p-3"
            >
              <div className="flex items-center gap-2" dir="ltr">
                <span className="w-9 shrink-0 text-center text-[11px] font-bold tabular-nums text-muted">
                  {fmtTime(cur)}
                </span>
                <input
                  type="range"
                  min={0}
                  max={dur > 0 ? dur : 0}
                  step={0.1}
                  value={dur > 0 ? Math.min(cur, dur) : 0}
                  onChange={(e) => seekTo(Number(e.target.value))}
                  disabled={dur <= 0}
                  aria-label="موضع التشغيل"
                  className="audio-range min-w-0 flex-1 cursor-pointer"
                  style={{
                    background: `linear-gradient(to right, #d9a53b ${pct}%, #e6dfd1 ${pct}%)`,
                  }}
                />
                <span className="w-9 shrink-0 text-center text-[11px] font-bold tabular-nums text-muted">
                  {fmtTime(dur)}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => seekBy(-10)}
                  disabled={dur <= 0}
                  title="ارجع 10 ثوانٍ"
                  aria-label="ارجع 10 ثوانٍ"
                  className="rounded-lg border border-line bg-white px-2.5 py-1.5 font-bold text-navy hover:bg-cream disabled:opacity-40"
                >
                  <span dir="ltr">−10s</span>
                </button>
                <button
                  type="button"
                  onClick={() => seekBy(10)}
                  disabled={dur <= 0}
                  title="تقدم 10 ثوانٍ"
                  aria-label="تقدم 10 ثوانٍ"
                  className="rounded-lg border border-line bg-white px-2.5 py-1.5 font-bold text-navy hover:bg-cream disabled:opacity-40"
                >
                  <span dir="ltr">+10s</span>
                </button>
                <label className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1.5 font-bold text-navy">
                  <span className="text-[11px] font-semibold text-muted">السرعة</span>
                  <select
                    value={rate}
                    onChange={(e) => setRate(Number(e.target.value))}
                    aria-label="سرعة الصوت"
                    className="bg-transparent text-xs font-bold text-navy outline-none"
                  >
                    {[0.75, 1, 1.25, 1.5, 2].map((r) => (
                      <option key={r} value={r}>
                        {r}×
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-pressed={muted}
                  className={
                    "rounded-lg border px-2.5 py-1.5 font-bold transition " +
                    (muted
                      ? "border-gold bg-gold/20 text-navy"
                      : "border-line bg-white text-navy hover:bg-cream")
                  }
                >
                  {muted ? "الصوت مكتوم" : "كتم الصوت"}
                </button>
              </div>
            </div>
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

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => void downloadLesson()}
              disabled={dl === "busy"}
              className="rounded-lg border border-line bg-white px-3 py-1.5 font-semibold text-navy hover:bg-cream disabled:opacity-50"
            >
              {dl === "busy"
                ? `جارٍ التنزيل… ${dlCount}/${pages.length}`
                : dl === "done"
                  ? "✓ محمّل للاستماع دون اتصال"
                  : "تنزيل صوت الدرس (استماع دون اتصال)"}
            </button>
            {dl === "done" ? (
              <Link href="/downloads" className="font-bold text-navy-3 hover:underline">
                اذهب إلى التنزيلات ←
              </Link>
            ) : dl === "unsupported" ? (
              <span className="text-muted">التنزيل غير مدعوم في هذا المتصفح.</span>
            ) : dl === "error" ? (
              <span className="text-red-700">تعذّر التنزيل. حاول مرة أخرى.</span>
            ) : null}
          </div>

          {showText ? (
            <div className="relative mt-4">
              <div
                dir={lang === "en" ? "ltr" : "rtl"}
                lang={lang}
                className="lesson-prose lesson-prose-sm max-h-[340px] overflow-y-auto rounded-xl border border-line bg-[#fdfcf9] p-4"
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
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-xl opacity-[0.10]"
                style={wmStyle}
              />
            </div>
          ) : null}

          {audioSrc ? (
            <audio
              key={`${idx}-${lang}`}
              ref={audioRef}
              preload="metadata"
              onEnded={onEnded}
              onPlay={() => {
                setPlaying(true);
                if (listenStart.current === null) listenStart.current = performance.now();
                const k = `${idx}-${lang}`;
                if (onAudioPlay && !trackedPlays.current.has(k)) {
                  trackedPlays.current.add(k);
                  onAudioPlay();
                }
              }}
              onPause={() => {
                setPlaying(false);
                flushListen();
              }}
              onTimeUpdate={(e) => setCur(e.currentTarget.currentTime)}
              onSeeking={(e) => setCur(e.currentTarget.currentTime)}
              onDurationChange={(e) => {
                const d = e.currentTarget.duration;
                setDur(isFinite(d) ? d : 0);
              }}
              onLoadedMetadata={(e) => {
                const a = e.currentTarget;
                if (isFinite(a.duration)) setDur(a.duration);
                if (pendingSeek.current !== null) {
                  a.currentTime = pendingSeek.current;
                  setCur(pendingSeek.current);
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
