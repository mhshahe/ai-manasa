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
    blocked: v.optional(v.boolean()),
    // كود الإحالة الخاص بالطالب + من أحاله (طالب دعاه بكوده عند التسجيل).
    referralCode: v.optional(v.string()),
    referredBy: v.optional(v.id("users")),
    referredAt: v.optional(v.number()),
    createdAt: v.optional(v.number()),
  })
    .index("by_email", ["email"])
    .index("by_phone", ["phone"])
    .index("by_username", ["username"])
    .index("by_referral_code", ["referralCode"])
    .index("by_referred_by", ["referredBy"]),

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

  // تقدّم الطالب: إكمال الدرس + آخر صفحة وصل إليها في الشرح التفاعلي.
  progress: defineTable({
    userId: v.id("users"),
    lessonSlug: v.string(),
    done: v.boolean(),
    lastPage: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_lesson", ["userId", "lessonSlug"]),

  // نتائج الاختبارات المحفوظة للطالب (اختبار الدرس + الاختبار الشامل "exam").
  quizAttempts: defineTable({
    userId: v.id("users"),
    lessonSlug: v.string(),
    correct: v.number(),
    total: v.number(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_lesson", ["userId", "lessonSlug"]),

  // الباقات المدفوعة: كل باقة سعر ومدة (بالأيام) وقائمة دروس وقائمة اختبارات.
  plans: defineTable({
    title: v.string(),
    description: v.optional(v.string()),
    price: v.number(),
    durationDays: v.number(),
    lessonSlugs: v.array(v.string()),
    quizSlugs: v.array(v.string()),
    active: v.boolean(),
    order: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }),

  // الاشتراكات: صلاحية مؤقتة لطالب معيّن (لقطة من قيم الباقة وقت الشراء).
  subscriptions: defineTable({
    userId: v.id("users"),
    planId: v.optional(v.id("plans")),
    title: v.string(),
    price: v.number(),
    durationDays: v.number(),
    startsAt: v.number(),
    expiresAt: v.number(),
    lessonSlugs: v.array(v.string()),
    quizSlugs: v.array(v.string()),
    paymentMethod: v.optional(v.string()),
    note: v.optional(v.string()),
    createdBy: v.id("users"),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_expires", ["expiresAt"]),

  // طلبات الاشتراك القادمة من الطلاب (مع صورة إثبات الدفع) ليراجعها المدير.
  subscriptionRequests: defineTable({
    userId: v.id("users"),
    planId: v.optional(v.id("plans")),
    title: v.string(),
    price: v.number(),
    durationDays: v.number(),
    lessonSlugs: v.array(v.string()),
    quizSlugs: v.array(v.string()),
    paymentMethod: v.optional(v.string()),
    note: v.optional(v.string()),
    discountCode: v.optional(v.string()),
    discountPercent: v.optional(v.number()),
    screenshotId: v.optional(v.id("_storage")),
    status: v.union(v.literal("pending"), v.literal("approved"), v.literal("rejected")),
    adminNote: v.optional(v.string()),
    reviewedBy: v.optional(v.id("users")),
    reviewedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"]),

  // طلبات «نسيت كلمة السر» من صفحة الدخول (تصل للمدير ليعيد التعيين).
  passwordResetRequests: defineTable({
    userId: v.id("users"),
    username: v.string(),
    phone: v.string(),
    status: v.union(v.literal("pending"), v.literal("done")),
    createdAt: v.number(),
    doneAt: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"]),

  // إحصائيات الاستخدام اليومية (مجمّعة): فتح الدروس وتشغيل الصوت وإنهاء الاختبارات
  // لكل درس ولكل يوم — تُستخدم في رسوم لوحة المدير.
  usageDaily: defineTable({
    key: v.string(),
    day: v.string(),
    type: v.string(),
    lessonSlug: v.string(),
    page: v.optional(v.number()),
    count: v.number(),
    updatedAt: v.number(),
  })
    .index("by_key", ["key"])
    .index("by_day", ["day"]),

  // أكواد الخصم: نسبة مئوية من سعر الباقة، مع حد للاستخدام وتاريخ انتهاء اختياريين.
  discountCodes: defineTable({
    code: v.string(),
    percent: v.number(),
    active: v.boolean(),
    maxUses: v.optional(v.number()),
    uses: v.number(),
    expiresAt: v.optional(v.number()),
    note: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_code", ["code"]),

  // محتوى HTML يرفعه المدير (شرح إضافي أو اختبار إضافي) ويُربط بدرس ويُعرض داخل إطار.
  lessonEmbeds: defineTable({
    lessonSlug: v.string(),
    kind: v.union(v.literal("explanation"), v.literal("quiz")),
    title: v.string(),
    fileId: v.id("_storage"),
    order: v.number(),
    active: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_lesson", ["lessonSlug"]),

  // سجل العمليات الإدارية.
  auditLog: defineTable({
    adminId: v.id("users"),
    action: v.string(),
    details: v.string(),
    createdAt: v.number(),
  }).index("by_created", ["createdAt"]),

  // إعدادات النظام المالي (سجل واحد بمفتاح main).
  settings: defineTable({
    key: v.string(),
    paywallEnabled: v.boolean(),
    freeLessonSlugs: v.array(v.string()),
    freeQuizSlugs: v.array(v.string()),
    subscribeNote: v.optional(v.string()),
    updatedAt: v.number(),
  }).index("by_key", ["key"]),
});
