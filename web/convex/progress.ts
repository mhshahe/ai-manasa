import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// تعليم درس كمكتمل/غير مكتمل للمستخدم المسجَّل الدخول.
export const markDone = mutation({
  args: { lessonSlug: v.string(), done: v.boolean() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new Error("Not signed in");
    const existing = await ctx.db
      .query("progress")
      .withIndex("by_user_lesson", (q) =>
        q.eq("userId", userId).eq("lessonSlug", args.lessonSlug),
      )
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, { done: args.done, updatedAt: Date.now() });
      return existing._id;
    }
    return await ctx.db.insert("progress", {
      userId,
      lessonSlug: args.lessonSlug,
      done: args.done,
      updatedAt: Date.now(),
    });
  },
});

// حفظ آخر صفحة وصل إليها الطالب في الشرح التفاعلي المسموع (لاستكمال من حيث توقف).
export const setLastPage = mutation({
  args: { lessonSlug: v.string(), page: v.number() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    if (!/^\d-\d$/.test(args.lessonSlug)) return null;
    if (!Number.isInteger(args.page) || args.page < 0 || args.page > 500) return null;
    const existing = await ctx.db
      .query("progress")
      .withIndex("by_user_lesson", (q) =>
        q.eq("userId", userId).eq("lessonSlug", args.lessonSlug),
      )
      .unique();
    const now = Date.now();
    if (existing) {
      if (existing.lastPage === args.page) return existing._id;
      await ctx.db.patch(existing._id, { lastPage: args.page, updatedAt: now });
      return existing._id;
    }
    return await ctx.db.insert("progress", {
      userId,
      lessonSlug: args.lessonSlug,
      done: false,
      lastPage: args.page,
      updatedAt: now,
    });
  },
});

// آخر صفحة محفوظة لدرس معيّن للمستخدم الحالي (أو null).
export const getLastPage = query({
  args: { lessonSlug: v.string() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const existing = await ctx.db
      .query("progress")
      .withIndex("by_user_lesson", (q) =>
        q.eq("userId", userId).eq("lessonSlug", args.lessonSlug),
      )
      .unique();
    return existing?.lastPage ?? null;
  },
});

// تقدّم المستخدم الحالي.
export const listProgress = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return [];
    const rows = await ctx.db
      .query("progress")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    return rows.map((r) => ({
      _id: r._id,
      lessonSlug: r.lessonSlug,
      done: r.done,
      lastPage: r.lastPage ?? null,
      updatedAt: r.updatedAt,
    }));
  },
});
