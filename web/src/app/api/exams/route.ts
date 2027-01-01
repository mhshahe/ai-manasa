import { NextResponse, type NextRequest } from "next/server";
import { UNITS } from "@/lib/content";
import { getLessonContent } from "@/generated/lessons";
import { checkLessonsServer, tokenFromRequest } from "@/lib/lesson-access-server";

// بنك أسئلة الاختبار الشامل: يُرسل فقط أسئلة الدروس والاختبارات المسموح بها لصاحب الرمز
// (لا تُضمَّن أسئلة الدروس المحمية في صفحة الاختبار).

export const dynamic = "force-dynamic";

const ALL = UNITS.flatMap((u) => u.lessons.map((l) => ({ code: l.code, unit: u.unit })));

export async function GET(req: NextRequest) {
  const accessMap = await checkLessonsServer(
    ALL.map((l) => l.code),
    tokenFromRequest(req),
  );

  const lessons: {
    code: string;
    unit: number;
    mcq: { stem: string; options: string[]; answer: number; explain: string }[];
    tf: { text: string; answer: boolean; correction: string }[];
  }[] = [];

  for (const l of ALL) {
    const access = accessMap.get(l.code);
    if (!access?.quiz) continue;
    const c = getLessonContent(l.code);
    if (!c) continue;
    if (c.quiz.mcq.length === 0 && c.quiz.tf.length === 0) continue;
    lessons.push({
      code: l.code,
      unit: l.unit,
      mcq: c.quiz.mcq,
      tf: c.quiz.tf,
    });
  }

  return NextResponse.json({ lessons }, { headers: { "Cache-Control": "no-store" } });
}
