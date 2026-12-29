import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // المستخدمون: يُنشأ السجل عبر Convex Auth (اسم مستخدم/كلمة سر)
  // ويُكمَّل بالاسم والهاتف والبريد عبر users.completeProfile.
  users: defineTable({
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    image: v.optional(v.string()),
    username: v.optional(v.string()),
    phone: v.optional(v.string()),
    role: v.union(v.literal("student"), v.literal("admin")),
    createdAt: v.optional(v.number()),
  })
    .index("by_email", ["email"])
    .index("by_phone", ["phone"])
    .index("by_username", ["username"]),

  levels: defineTable({
    slug: v.string(),
    titleAr: v.string(),
    titleEn: v.optional(v.string()),
    order: v.number(),
    description: v.optional(v.string()),
  }).index("by_slug", ["slug"]),

  units: defineTable({
    levelSlug: v.string(),
    slug: v.string(),
    titleAr: v.string(),
    titleEn: v.optional(v.string()),
    order: v.number(),
    term: v.number(),
    description: v.optional(v.string()),
  })
    .index("by_slug", ["slug"])
    .index("by_level", ["levelSlug"]),

  lessons: defineTable({
    unitSlug: v.string(),
    slug: v.string(),
    titleAr: v.string(),
    titleEn: v.optional(v.string()),
    order: v.number(),
    parmagaUrl: v.optional(v.string()),
    audioUrl: v.optional(v.string()),
    summary: v.optional(v.string()),
  })
    .index("by_slug", ["slug"])
    .index("by_unit", ["unitSlug"]),

  lessonServices: defineTable({
    lessonSlug: v.string(),
    kind: v.string(),
    titleAr: v.string(),
    url: v.string(),
    order: v.number(),
  }).index("by_lesson", ["lessonSlug"]),

  unitServices: defineTable({
    unitSlug: v.string(),
    kind: v.string(),
    titleAr: v.string(),
    url: v.string(),
    order: v.number(),
  }).index("by_unit", ["unitSlug"]),

  progress: defineTable({
    userId: v.id("users"),
    lessonSlug: v.string(),
    done: v.boolean(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_lesson", ["userId", "lessonSlug"]),
});
