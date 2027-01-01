import { NextResponse, type NextRequest } from "next/server";
import { UNITS } from "@/lib/content";
import { getLessonContent } from "@/generated/lessons";
import glossary from "@/generated/glossary.json";
import { checkLessonsServer, tokenFromRequest } from "@/lib/lesson-access-server";

// البحث الذكي: يبحث داخل نص الدروس المتاحة لصاحب الرمز فقط + قاموس المصطلحات،
// ويعيد أفضل المقتطفات (إجابات من المنهج فقط). نص الدروس المحمية لا يُفهرس للزوار.

export const dynamic = "force-dynamic";

const ALL = UNITS.flatMap((u) => u.lessons.map((l) => ({ code: l.code, title: l.titleAr, unit: u.unit })));

function norm(s: string): string {
  return s
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .toLowerCase();
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function chunksOf(html: string): string[] {
  return html
    .replace(/<(?:br|\/p|\/li|\/h[2-6]|\/tr|\/div|\/td|\/th)[^>]*>/gi, "\n")
    .split("\n")
    .map(stripHtml)
    .filter((s) => s.length >= 12);
}

function snippet(text: string, words: string[], max = 190): string {
  const n = norm(text);
  let idx = -1;
  for (const w of words) {
    const i = n.indexOf(w);
    if (i >= 0 && (idx < 0 || i < idx)) idx = i;
  }
  if (idx < 0 || text.length <= max) return text.slice(0, max);
  const start = Math.max(0, idx - 60);
  return (start > 0 ? "…" : "") + text.slice(start, start + max) + "…";
}

export async function GET(req: NextRequest) {
  const raw = (req.nextUrl.searchParams.get("q") ?? "").trim();
  const words = norm(raw)
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2)
    .slice(0, 6);
  if (words.length === 0) {
    return NextResponse.json({ lessons: [], pages: [], terms: [] });
  }

  const accessMap = await checkLessonsServer(
    ALL.map((l) => l.code),
    tokenFromRequest(req),
  );

  type LessonHit = { code: string; title: string; sub: string; snippet: string; score: number };
  type PageHit = { code: string; pageNo: number; title: string; unit: number; snippet: string; score: number };
  const lessonHits: LessonHit[] = [];
  const pageHits: PageHit[] = [];

  for (const l of ALL) {
    const access = accessMap.get(l.code);
    if (!access?.lesson) continue;
    const c = getLessonContent(l.code);
    if (!c) continue;
    const chunks = chunksOf(c.explanationHtml);
    let best: { chunk: string; score: number } | null = null;
    for (const chunk of chunks) {
      const n = norm(chunk);
      let score = 0;
      for (const w of words) if (n.includes(w)) score++;
      if (score === 0) continue;
      if (!best || score > best.score) best = { chunk, score };
    }
    if (best) {
      lessonHits.push({
        code: l.code,
        title: `${l.code} — ${l.title}`,
        sub: `الوحدة ${l.unit}: ${UNITS.find((u) => u.unit === l.unit)?.titleAr ?? ""}`,
        snippet: snippet(best.chunk, words),
        score: best.score,
      });
    }
    // فصول الشرح التفاعلي: العنوان + نص الترجمة/الشرح لكل صفحة.
    const pages = c.interactive?.pages ?? [];
    for (const p of pages) {
      const capText = [...(p.captionsAr ?? []), ...(p.captionsEn ?? [])]
        .map((x) => x.text)
        .find((t) => {
          const n = norm(t);
          return words.every((w) => n.includes(w)) || (words.length > 1 && words.some((w) => n.includes(w)));
        });
      const titleMatch = words.every((w) => norm(p.title).includes(w));
      if (!titleMatch && !capText) continue;
      const all = capText ? words.filter((w) => norm(capText).includes(w)).length : 0;
      pageHits.push({
        code: l.code,
        pageNo: p.no,
        title: p.title,
        unit: l.unit,
        snippet: snippet(capText ?? p.title, words),
        score: (titleMatch ? words.length + 1 : 0) + all,
      });
    }
  }

  lessonHits.sort((a, b) => b.score - a.score || a.code.localeCompare(b.code));
  pageHits.sort((a, b) => b.score - a.score || a.code.localeCompare(b.code) || a.pageNo - b.pageNo);

  const termHits = glossary.terms
    .map((t) => {
      const hay = norm(`${t.ar} ${t.en} ${t.search}`);
      const score = words.reduce((a, w) => a + (hay.includes(w) ? 1 : 0), 0);
      return { t, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map(({ t }) => ({
      ar: t.ar,
      en: t.en,
      lesson: t.lesson,
      unit: t.unit,
      mean: stripHtml(t.mean).slice(0, 200),
    }));

  return NextResponse.json(
    {
      lessons: lessonHits.slice(0, 8).map(({ code, title, sub, snippet: sn }) => ({
        code,
        title,
        sub,
        snippet: sn,
      })),
      pages: pageHits.slice(0, 8).map(({ code, pageNo, title, unit, snippet: sn }) => ({
        code,
        pageNo,
        title,
        unit,
        snippet: sn,
      })),
      terms: termHits,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
