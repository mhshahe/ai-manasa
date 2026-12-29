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

// تقدّم المستخدم الحالي.
export const listProgress = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return [];
    return await ctx.db
      .query("progress")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
  },
});
