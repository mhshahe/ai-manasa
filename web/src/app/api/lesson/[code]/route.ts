import { NextResponse, type NextRequest } from "next/server";
import { getLessonContent } from "@/generated/lessons";
import {
  checkLessonsServer,
  getLessonEmbedsServer,
  tokenFromRequest,
} from "@/lib/lesson-access-server";

// تقديم محتوى الدرس (النص + الشرح التفاعلي + الأسئلة) بعد التحقق من الصلاحية على الخادم.
// نص الدرس لا يُضمَّن في صفحة HTML؛ لا يصل للواجهة إلا بعد فحص billing.checkLesson
// برمز جلسة الطالب (Authorization: Bearer) — أو يكون الدرس مجانيًا/النظام المدفوع متوقفًا.

const CODE_RE = /^\d-\d$/;

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  if (!CODE_RE.test(code)) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  const c = getLessonContent(code);
  if (!c) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const token = tokenFromRequest(req);
  const [accessMap, embeds] = await Promise.all([
    checkLessonsServer([code], token),
    getLessonEmbedsServer(code, token),
  ]);
  const access = accessMap.get(code) ?? { lesson: false, quiz: false };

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
      embeds,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
