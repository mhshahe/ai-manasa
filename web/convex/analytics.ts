import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./shared";

// إحصائيات الاستخدام: عدّادات يومية مجمّعة (فتح درس / تشغيل صوت / إنهاء اختبار)
// تُكتب من الواجهة عند الاستخدام، ويقرأها المدير فقط على شكل رسوم بيانية.

const DAY_MS = 24 * 60 * 60 * 1000;
// توقيت القاهرة = UTC+2 (نثبّت الإزاحة حتى تكون الأيام متسقة دائمًا).
const TZ_OFFSET_MS = 2 * 60 * 60 * 1000;
const SLUG_RE = /^\d-\d$/;

function dayKey(ms: number): string {
  return new Date(ms + TZ_OFFSET_MS).toISOString().slice(0, 10);
}

type Bucket = { views: number; plays: number; quizzes: number };

function emptyBucket(): Bucket {
  return { views: 0, plays: 0, quizzes: 0 };
}

function addToBucket(b: Bucket, type: string, n: number) {
  if (type === "lesson_view") b.views += n;
  else if (type === "audio_play") b.plays += n;
  else if (type === "quiz_done") b.quizzes += n;
}

// تسجيل حدث استخدام واحد (يستدعيه الزائر أو الطالب من صفحة الدرس).
export const track = mutation({
  args: {
    type: v.union(v.literal("lesson_view"), v.literal("audio_play"), v.literal("quiz_done")),
    lessonSlug: v.string(),
  },
  handler: async (ctx, args) => {
    if (!SLUG_RE.test(args.lessonSlug)) return null;
    const now = Date.now();
    const day = dayKey(now);
    const key = `${day}|${args.type}|${args.lessonSlug}`;
    const existing = await ctx.db
      .query("usageDaily")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, { count: existing.count + 1, updatedAt: now });
    } else {
      await ctx.db.insert("usageDaily", {
        key,
        day,
        type: args.type,
        lessonSlug: args.lessonSlug,
        count: 1,
        updatedAt: now,
      });
    }
    return null;
  },
});

// بيانات رسوم لوحة المدير: آخر 30 يومًا + أعلى الدروس استخدامًا + الإجماليات.
export const adminCharts = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const now = Date.now();
    const days: string[] = [];
    for (let i = 29; i >= 0; i--) days.push(dayKey(now - i * DAY_MS));

    const rows = await ctx.db
      .query("usageDaily")
      .withIndex("by_day", (q) => q.gte("day", days[0]))
      .collect();

    const perDay = new Map<string, Bucket>(days.map((d) => [d, emptyBucket()]));
    const perLesson = new Map<string, Bucket>();
    for (const r of rows) {
      const d = perDay.get(r.day);
      if (d) addToBucket(d, r.type, r.count);
      const l = perLesson.get(r.lessonSlug) ?? emptyBucket();
      addToBucket(l, r.type, r.count);
      perLesson.set(r.lessonSlug, l);
    }

    const daily = days.map((day) => ({ day, ...perDay.get(day)! }));
    const sum = (list: typeof daily): Bucket =>
      list.reduce(
        (a, d) => ({
          views: a.views + d.views,
          plays: a.plays + d.plays,
          quizzes: a.quizzes + d.quizzes,
        }),
        emptyBucket(),
      );

    const lessons = [...perLesson.entries()]
      .map(([slug, b]) => ({ slug, ...b }))
      .sort((a, b) => b.views + b.plays - (a.views + a.plays))
      .slice(0, 12);

    return {
      daily,
      lessons,
      totals: {
        today: sum(daily.slice(-1)),
        week: sum(daily.slice(-7)),
        month: sum(daily),
      },
      hasData: rows.some((r) => r.count > 0),
    };
  },
});
