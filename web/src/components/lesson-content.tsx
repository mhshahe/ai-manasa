"use client";

import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import { useConvexAuth, useMutation } from "convex/react";
import { useAuthToken } from "@convex-dev/auth/react";
import { api } from "../../convex/_generated/api";
import { CONVEX_CONFIGURED } from "@/lib/convex-ready";
import { LessonTabs, type LessonTab } from "@/components/lesson-tabs";
import { LessonViewer } from "@/components/lesson-viewer";
import { LessonQuiz } from "@/components/lesson-quiz";
import { LockCard } from "@/components/lesson-access";
import type { InteractivePage, LessonQuiz as LessonQuizData } from "@/generated/lessons";

// محتوى الدرس (النص + الشرح التفاعلي + الأسئلة) يُجلب من /api/lesson/[code]
// بعد فحص الصلاحية على الخادم — فلا يُرسل نص الدرس المحمي مع صفحة HTML.
type LessonData = {
  lesson: boolean;
  quizAllowed: boolean;
  pagesCount: number;
  quizCount: number;
  explanationHtml: string | null;
  interactive: { pages: InteractivePage[] } | null;
  quiz: LessonQuizData | null;
};

type TrackEvent = (args: {
  type: "lesson_view" | "audio_play" | "quiz_done";
  lessonSlug: string;
}) => Promise<unknown>;

export function LessonContent({ code, title }: { code: string; title?: string }) {
  if (!CONVEX_CONFIGURED) {
    return (
      <ContentBody code={code} title={title} token={null} signedIn={false} track={undefined} />
    );
  }
  return <ConnectedContent code={code} title={title} />;
}

function ConnectedContent({ code, title }: { code: string; title?: string }) {
  const token = useAuthToken();
  const { isLoading, isAuthenticated } = useConvexAuth();
  const track = useMutation(api.analytics.track);
  if (isLoading) {
    return (
      <div className="card p-8 text-center text-sm text-muted">جارٍ التحقق من صلاحية الوصول…</div>
    );
  }
  return (
    <ContentBody
      code={code}
      title={title}
      token={token ?? null}
      signedIn={isAuthenticated}
      track={track as TrackEvent}
    />
  );
}

function ContentBody({
  code,
  title,
  token,
  signedIn,
  track,
}: {
  code: string;
  title?: string;
  token: string | null;
  signedIn: boolean;
  track: TrackEvent | undefined;
}) {
  const [loaded, setLoaded] = useState<{
    key: string;
    data?: LessonData;
    error?: boolean;
  } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const viewed = useRef(false);
  // نعتمد على حالة الدخول لا على قيمة الرمز: تجديد رمز الجلسة لا يعيد تحميل الدرس.
  const reqKey = `${code}|${signedIn ? "in" : "out"}|${reloadKey}`;

  useEffect(() => {
    let alive = true;
    const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
    fetch(`/api/lesson/${encodeURIComponent(code)}`, { headers, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("http"))))
      .then((json: LessonData) => {
        if (alive) setLoaded({ key: reqKey, data: json });
      })
      .catch(() => {
        if (alive) setLoaded({ key: reqKey, error: true });
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, signedIn, reqKey]);

  const current = loaded?.key === reqKey ? loaded : null;
  const data = current?.data ?? null;
  const error = current?.error === true;

  // عدّاد مشاهدات الدرس (مرة واحدة لكل فتح صفحة).
  useEffect(() => {
    if (!data?.lesson || viewed.current || !track) return;
    viewed.current = true;
    void Promise.resolve(track({ type: "lesson_view", lessonSlug: code })).catch(() => {});
  }, [data, code, track]);

  // حماية النص: منع اختصارات النسخ/الحفظ/عرض المصدر/الطباعة داخل صفحة الدرس.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      const k = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      if (mod && ["c", "x", "s", "u", "p"].includes(k)) e.preventDefault();
      if (e.key === "F12") e.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // منع النسخ والقص والقائمة اليمنى والسحب لنص الدرس (مع السماح داخل حقول الإجابة).
  const guard = (e: SyntheticEvent) => {
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
    e.preventDefault();
  };

  if (error) {
    return (
      <div className="card p-8 text-center text-sm text-muted">
        <p>تعذّر تحميل الدرس. تحقق من الاتصال بالإنترنت وحاول مرة أخرى.</p>
        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          className="btn-navy mt-4 text-sm"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="card p-8 text-center text-sm text-muted">جارٍ تحميل الدرس…</div>
    );
  }

  const tabs: LessonTab[] = [];
  if (data.lesson && data.explanationHtml !== null) {
    tabs.push({
      id: "explain",
      label: "شرح الدرس",
      content: (
        <div>
          <div className="card p-5 sm:p-8">
            <article
              className="lesson-prose"
              dangerouslySetInnerHTML={{ __html: data.explanationHtml }}
            />
          </div>
          {!data.interactive ? (
            <p className="mt-4 rounded-2xl border border-dashed border-line bg-white/60 p-4 text-center text-xs leading-6 text-muted">
              الشرح التفاعلي المسموع لهذا الدرس قيد الإعداد — يمكنك الآن مذاكرة الشرح الكامل
              وحل أسئلة الدرس.
            </p>
          ) : null}
        </div>
      ),
    });
    if (data.interactive && data.interactive.pages.length > 0) {
      tabs.push({
        id: "interactive",
        label: "الشرح التفاعلي المسموع",
        badge: `${data.pagesCount} صفحة`,
        content: <LessonViewer pages={data.interactive.pages} code={code} title={title} />,
      });
    }
  }
  if (data.quizCount > 0) {
    tabs.push({
      id: "quiz",
      label: "اختبر نفسك",
      badge: data.quiz ? `${data.quizCount} سؤال` : "يتطلب اشتراكًا",
      content: data.quiz ? (
        <LessonQuiz quiz={data.quiz} code={code} />
      ) : (
        <LockCard code={code} kind="quiz" signedIn={signedIn} />
      ),
    });
  }

  if (tabs.length === 0) {
    return (
      <div className="space-y-4">
        <LockCard code={code} kind="lesson" signedIn={signedIn} />
        {data.quizCount > 0 && !data.quiz ? (
          <p className="text-center text-xs leading-6 text-muted">
            اختبار هذا الدرس متاح ضمن الاشتراك أيضًا. بعض الاختبارات مجانية للتدريب — راجع
            صفحة الباقات.
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className="lesson-protected"
      onCopy={guard}
      onCut={guard}
      onContextMenu={guard}
      onDragStart={guard}
    >
      <LessonTabs tabs={tabs} />
    </div>
  );
}
