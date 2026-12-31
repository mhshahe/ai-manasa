import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireSignedIn, SLUG_RE, type Fail } from "./shared";

// حفظ نتائج الاختبارات: اختبار الدرس (رمز مثل 1-1) والاختبار الشامل (exam).

const ATTEMPT_SLUG_RE = /^(\d-\d|exam)$/;
const MAX_ATTEMPTS_PER_SLUG = 30;

export const saveAttempt = mutation({
  args: {
    lessonSlug: v.string(),
    correct: v.number(),
    total: v.number(),
  },
  handler: async (ctx, args): Promise<{ ok: true; id: string } | Fail> => {
    const me = await requireSignedIn(ctx);
    if (me.blocked) return { ok: false, error: "BLOCKED" };
    if (!ATTEMPT_SLUG_RE.test(args.lessonSlug) && !SLUG_RE.test(args.lessonSlug)) {
      return { ok: false, error: "INVALID_SLUG" };
    }
    if (
      !Number.isInteger(args.total) ||
      !Number.isInteger(args.correct) ||
      args.total < 1 ||
      args.total > 100 ||
      args.correct < 0 ||
      args.correct > args.total
    ) {
      return { ok: false, error: "INVALID_SCORE" };
    }

    const id = await ctx.db.insert("quizAttempts", {
      userId: me._id,
      lessonSlug: args.lessonSlug,
      correct: args.correct,
      total: args.total,
      createdAt: Date.now(),
    });

    // نُبقي آخر 30 محاولة فقط لكل درس/اختبار حتى لا ينمو الجدول بلا حد.
    const all = await ctx.db
      .query("quizAttempts")
      .withIndex("by_user_lesson", (q) =>
        q.eq("userId", me._id).eq("lessonSlug", args.lessonSlug),
      )
      .collect();
    if (all.length > MAX_ATTEMPTS_PER_SLUG) {
      const sorted = all.sort((a, b) => a.createdAt - b.createdAt);
      const extra = sorted.slice(0, sorted.length - MAX_ATTEMPTS_PER_SLUG);
      for (const row of extra) await ctx.db.delete(row._id);
    }
    return { ok: true, id };
  },
});

// آخر المحاولات للمستخدم الحالي (الأحدث أولًا).
export const myAttempts = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return [];
    const rows = await ctx.db
      .query("quizAttempts")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(120);
    return rows.map((r) => ({
      _id: r._id,
      lessonSlug: r.lessonSlug,
      correct: r.correct,
      total: r.total,
      createdAt: r.createdAt,
    }));
  },
});
