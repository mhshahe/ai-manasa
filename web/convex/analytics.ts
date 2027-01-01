import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./shared";

// إحصائيات الاستخدام: عدّادات يومية مجمّعة (فتح درس / تشغيل صوت / إنهاء اختبار /
// ثواني استماع لكل صفحة) تُكتب من الواجهة عند الاستخدام، ويقرأها المدير فقط.

const DAY_MS = 24 * 60 * 60 * 1000;
// توقيت القاهرة = UTC+2 (نثبّت الإزاحة حتى تكون الأيام متسقة دائمًا).
const TZ_OFFSET_MS = 2 * 60 * 60 * 1000;
const SLUG_RE = /^\d-\d$/;

function dayKey(ms: number): string {
  return new Date(ms + TZ_OFFSET_MS).toISOString().slice(0, 10);
}

type Bucket = { views: number; plays: number; quizzes: number; seconds: number };

function emptyBucket(): Bucket {
  return { views: 0, plays: 0, quizzes: 0, seconds: 0 };
}

function addToBucket(b: Bucket, type: string, n: number) {
  if (type === "lesson_view") b.views += n;
  else if (type === "audio_play") b.plays += n;
  else if (type === "quiz_done") b.quizzes += n;
  else if (type === "listen_seconds") b.seconds += n;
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

// تسجيل مدة استماع لصفحة معيّنة بالثواني (تُرسل عند الإيقاف أو تغيير الصفحة).
export const trackListen = mutation({
  args: { lessonSlug: v.string(), page: v.number(), seconds: v.number() },
  handler: async (ctx, args) => {
    if (!SLUG_RE.test(args.lessonSlug)) return null;
    if (!Number.isInteger(args.page) || args.page < 1 || args.page > 500) return null;
    const sec = Math.round(args.seconds);
    if (!Number.isFinite(sec) || sec < 1 || sec > 600) return null;
    const now = Date.now();
    const day = dayKey(now);
    const key = `${day}|listen_seconds|${args.lessonSlug}|p${args.page}`;
    const existing = await ctx.db
      .query("usageDaily")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, { count: existing.count + sec, updatedAt: now });
    } else {
      await ctx.db.insert("usageDaily", {
        key,
        day,
        type: "listen_seconds",
        lessonSlug: args.lessonSlug,
        page: args.page,
        count: sec,
        updatedAt: now,
      });
    }
    return null;
  },
});

// بيانات رسوم لوحة المدير: آخر 30 يومًا + أعلى الدروس والصفحات + نسبة الإتمام.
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
    const perPage = new Map<string, { slug: string; page: number; seconds: number }>();
    for (const r of rows) {
      const d = perDay.get(r.day);
      if (d) addToBucket(d, r.type, r.count);
      const l = perLesson.get(r.lessonSlug) ?? emptyBucket();
      addToBucket(l, r.type, r.count);
      perLesson.set(r.lessonSlug, l);
      if (r.type === "listen_seconds") {
        const p = r.page ?? Number(/\|p(\d+)$/.exec(r.key)?.[1] ?? 0);
        if (p > 0) {
          const k = `${r.lessonSlug}|${p}`;
          const cur = perPage.get(k) ?? { slug: r.lessonSlug, page: p, seconds: 0 };
          cur.seconds += r.count;
          perPage.set(k, cur);
        }
      }
    }

    const daily = days.map((day) => ({ day, ...perDay.get(day)! }));
    const sum = (list: typeof daily): Bucket =>
      list.reduce(
        (a, d) => ({
          views: a.views + d.views,
          plays: a.plays + d.plays,
          quizzes: a.quizzes + d.quizzes,
          seconds: a.seconds + d.seconds,
        }),
        emptyBucket(),
      );

    const lessons = [...perLesson.entries()]
      .map(([slug, b]) => ({ slug, ...b }))
      .sort((a, b) => b.views + b.plays - (a.views + a.plays))
      .slice(0, 12);

    const pages = [...perPage.values()].sort((a, b) => b.seconds - a.seconds).slice(0, 10);

    // نسبة إتمام كل درس: عدد الطلاب الذين أنهوا الدرس ÷ عدد حسابات الطلاب.
    const users = await ctx.db.query("users").collect();
    const students = users.filter((u) => u.role === "student" && !u.blocked).length;
    const progressRows = await ctx.db.query("progress").collect();
    const doneByLesson = new Map<string, number>();
    for (const p of progressRows) {
      if (p.done) doneByLesson.set(p.lessonSlug, (doneByLesson.get(p.lessonSlug) ?? 0) + 1);
    }
    const completion = [...doneByLesson.entries()]
      .map(([slug, done]) => ({
        slug,
        done,
        students,
        percent: students > 0 ? Math.round((done / students) * 100) : 0,
      }))
      .sort((a, b) => b.percent - a.percent);

    return {
      daily,
      lessons,
      pages,
      completion,
      students,
      totals: {
        today: sum(daily.slice(-1)),
        week: sum(daily.slice(-7)),
        month: sum(daily),
      },
      hasData: rows.some((r) => r.count > 0),
    };
  },
});
