import { NextResponse, type NextRequest } from "next/server";
import { getLessonContent } from "@/generated/lessons";

// تقديم محتوى الدرس (النص + الشرح التفاعلي + الأسئلة) بعد التحقق من الصلاحية على الخادم.
// نص الدرس لا يُضمَّن في صفحة HTML؛ لا يصل للواجهة إلا بعد فحص billing.checkLesson
// برمز جلسة الطالب (Authorization: Bearer) — أو يكون الدرس مجانيًا/النظام المدفوع متوقفًا.

const CONVEX_URL = process.env.NEXT_PUBLIC_CONVEX_URL ?? "";
const CODE_RE = /^\d-\d$/;

export const dynamic = "force-dynamic";

type Access = { lesson: boolean; quiz: boolean };

async function checkAccess(code: string, token: string | null): Promise<Access> {
  // لم تُضبط قاعدة البيانات (تشغيل محلي بلا خادم): نسمح بالمحتوى.
  if (!CONVEX_URL) return { lesson: true, quiz: true };
  try {
    const res = await fetch(`${CONVEX_URL}/api/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        path: "billing:checkLesson",
        args: { lessonSlug: code },
        format: "json",
      }),
      cache: "no-store",
    });
    if (!res.ok) return { lesson: false, quiz: false };
    const data = (await res.json()) as {
      status?: string;
      value?: { lesson?: boolean; quiz?: boolean };
    };
    if (data.status !== "success") return { lesson: false, quiz: false };
    return { lesson: data.value?.lesson === true, quiz: data.value?.quiz === true };
  } catch {
    return { lesson: false, quiz: false };
  }
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  if (!CODE_RE.test(code)) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  const c = getLessonContent(code);
  if (!c) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const auth = req.headers.get("authorization");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  const access = await checkAccess(code, token);

  const quizCount =
    c.quiz.mcq.length + c.quiz.tf.length + c.quiz.fill.length + c.quiz.essay.length;

  return NextResponse.json(
    {
      lesson: access.lesson,
      quizAllowed: access.quiz,
      pagesCount: c.interactive?.pages.length ?? 0,
      quizCount,
      explanationHtml: access.lesson ? c.explanationHtml : null,
      interactive: access.lesson ? c.interactive : null,
      quiz: access.quiz ? c.quiz : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
