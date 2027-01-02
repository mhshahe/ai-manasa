// فحص صلاحية الدروس على الخادم عبر Convex (billing.checkLessons) — يُستخدم في
// مسارات API التي تقدّم المحتوى المحمي (الدرس، الاختبار الشامل، البحث الذكي).

const CONVEX_URL = process.env.NEXT_PUBLIC_CONVEX_URL ?? "";

export type LessonAccess = { lesson: boolean; quiz: boolean };

export async function checkLessonsServer(
  slugs: string[],
  token: string | null,
): Promise<Map<string, LessonAccess>> {
  const out = new Map<string, LessonAccess>();
  // لم تُضبط قاعدة البيانات (تشغيل محلي بلا خادم): نسمح بالمحتوى.
  if (!CONVEX_URL) {
    for (const s of slugs) out.set(s, { lesson: true, quiz: true });
    return out;
  }
  for (const s of slugs) out.set(s, { lesson: false, quiz: false });
  try {
    const res = await fetch(`${CONVEX_URL}/api/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        path: "billing:checkLessons",
        args: { lessonSlugs: slugs.slice(0, 60) },
        format: "json",
      }),
      cache: "no-store",
    });
    if (!res.ok) return out;
    const data = (await res.json()) as {
      status?: string;
      value?: { slug: string; lesson?: boolean; quiz?: boolean }[];
    };
    if (data.status !== "success" || !Array.isArray(data.value)) return out;
    for (const row of data.value) {
      if (typeof row.slug === "string") {
        out.set(row.slug, { lesson: row.lesson === true, quiz: row.quiz === true });
      }
    }
  } catch {
    // نبقي الجميع غير مسموح عند تعذّر الاتصال.
  }
  return out;
}

export type LessonEmbedItem = { _id: string; title: string; url: string };
export type LessonEmbeds = { explanation: LessonEmbedItem[]; quiz: LessonEmbedItem[] };

// جلب المحتوى الإضافي (HTML) لدرس من Convex — الاستعلام نفسه يفحص صلاحية الوصول.
export async function getLessonEmbedsServer(
  slug: string,
  token: string | null,
): Promise<LessonEmbeds> {
  const empty: LessonEmbeds = { explanation: [], quiz: [] };
  if (!CONVEX_URL) return empty;
  try {
    const res = await fetch(`${CONVEX_URL}/api/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        path: "embeds:listForLesson",
        args: { lessonSlug: slug },
        format: "json",
      }),
      cache: "no-store",
    });
    if (!res.ok) return empty;
    const data = (await res.json()) as {
      status?: string;
      value?: { explanation?: LessonEmbedItem[]; quiz?: LessonEmbedItem[] };
    };
    if (data.status !== "success" || !data.value) return empty;
    return {
      explanation: Array.isArray(data.value.explanation) ? data.value.explanation : [],
      quiz: Array.isArray(data.value.quiz) ? data.value.quiz : [],
    };
  } catch {
    return empty;
  }
}

export function tokenFromRequest(req: Request): string | null {
  const auth = req.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) return auth.slice(7);
  return null;
}
