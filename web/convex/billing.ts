import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import {
  activeSubsFor,
  cleanSlugs,
  cleanText,
  DAY_MS,
  insertSubscription,
  isValidDuration,
  isValidPrice,
  requireAdmin,
  settingsFor,
  SETTINGS_KEY,
  writeAudit,
  type Fail,
} from "./shared";

// النظام المالي: باقات + اشتراكات + إعدادات مجانية/مدفوعة.
// صلاحية الوصول تُحسب دائمًا على الخادم من هذه الجداول، والواجهة تعرض النتيجة فقط.

// ---------------------------------------------------------------- public queries

// صفحة الأسعار: الباقات النشطة + المجاني + ملاحظات الاشتراك.
export const getPricing = query({
  args: {},
  handler: async (ctx) => {
    const settings = await settingsFor(ctx);
    const plans = await ctx.db.query("plans").collect();
    return {
      ...settings,
      plans: plans
        .filter((p) => p.active)
        .sort((a, b) => a.order - b.order)
        .map((p) => ({
          _id: p._id,
          title: p.title,
          description: p.description ?? "",
          price: p.price,
          durationDays: p.durationDays,
          lessonSlugs: p.lessonSlugs,
          quizSlugs: p.quizSlugs,
        })),
    };
  },
});

// صلاحية الوصول لدرس واختباره للمستخدم الحالي (أو الزائر) — منطق مشترك.
export async function accessFor(ctx: QueryCtx, slug: string) {
  {
    const settings = await settingsFor(ctx);
    const userId = await getAuthUserId(ctx);
    const freeLesson = settings.freeLessonSlugs.includes(slug);
    const freeQuiz = settings.freeQuizSlugs.includes(slug);
    const base = {
      paywallEnabled: settings.paywallEnabled,
      signedIn: userId !== null,
      admin: false,
      blocked: false,
      freeLesson,
      freeQuiz,
      lesson: freeLesson,
      quiz: freeQuiz,
    };
    if (userId === null) {
      if (!settings.paywallEnabled) return { ...base, lesson: true, quiz: true };
      return base;
    }

    const me = await ctx.db.get("users", userId);
    if (me?.blocked) {
      return { ...base, blocked: true, lesson: false, quiz: false };
    }
    if (me?.role === "admin") {
      return { ...base, admin: true, lesson: true, quiz: true };
    }
    if (!settings.paywallEnabled) {
      return { ...base, lesson: true, quiz: true };
    }

    const subs = await activeSubsFor(ctx, userId);
    let lesson = freeLesson;
    let quiz = freeQuiz;
    for (const s of subs) {
      if (s.lessonSlugs.includes(slug)) lesson = true;
      if (s.quizSlugs.includes(slug)) quiz = true;
    }
    return { ...base, lesson, quiz };
  }
}

// فحص صلاحية الوصول لدرس واختباره للمستخدم الحالي (أو الزائر).
export const checkLesson = query({
  args: { lessonSlug: v.string() },
  handler: async (ctx, args) => await accessFor(ctx, args.lessonSlug),
});

// فحص جماعي لعدة دروس (تستخدمه صفحات الاختبار الشامل والبحث الذكي).
export const checkLessons = query({
  args: { lessonSlugs: v.array(v.string()) },
  handler: async (ctx, args) => {
    const out: { slug: string; lesson: boolean; quiz: boolean }[] = [];
    for (const slug of args.lessonSlugs.slice(0, 60)) {
      const a = await accessFor(ctx, slug);
      out.push({ slug, lesson: a.lesson, quiz: a.quiz });
    }
    return out;
  },
});

// صلاحيات المستخدم الحالي كاملة (للوحة الطالب).
export const myAccess = query({
  args: {},
  handler: async (ctx) => {
    const settings = await settingsFor(ctx);
    const userId = await getAuthUserId(ctx);
    const base = {
      signedIn: false,
      admin: false,
      blocked: false,
      paywallEnabled: settings.paywallEnabled,
      freeLessonSlugs: settings.freeLessonSlugs,
      freeQuizSlugs: settings.freeQuizSlugs,
      lessonSlugs: settings.freeLessonSlugs,
      quizSlugs: settings.freeQuizSlugs,
      subscriptions: [] as {
        _id: Id<"subscriptions">;
        title: string;
        price: number;
        durationDays: number;
        startsAt: number;
        expiresAt: number;
        lessonSlugs: string[];
        quizSlugs: string[];
        paymentMethod: string;
      }[],
      activeUntil: null as number | null,
    };
    if (userId === null) return base;

    const me = await ctx.db.get("users", userId);
    const admin = me?.role === "admin";
    if (me?.blocked) {
      return {
        ...base,
        signedIn: true,
        blocked: true,
        lessonSlugs: [],
        quizSlugs: [],
      };
    }
    const subs = await activeSubsFor(ctx, userId);

    const lessons = new Set<string>(settings.freeLessonSlugs);
    const quizzes = new Set<string>(settings.freeQuizSlugs);
    for (const s of subs) {
      for (const l of s.lessonSlugs) lessons.add(l);
      for (const q of s.quizSlugs) quizzes.add(q);
    }

    return {
      signedIn: true,
      admin,
      blocked: false,
      paywallEnabled: settings.paywallEnabled,
      freeLessonSlugs: settings.freeLessonSlugs,
      freeQuizSlugs: settings.freeQuizSlugs,
      lessonSlugs: admin ? [] : [...lessons],
      quizSlugs: admin ? [] : [...quizzes],
      subscriptions: subs.map((s) => ({
        _id: s._id,
        title: s.title,
        price: s.price,
        durationDays: s.durationDays,
        startsAt: s.startsAt,
        expiresAt: s.expiresAt,
        lessonSlugs: s.lessonSlugs,
        quizSlugs: s.quizSlugs,
        paymentMethod: s.paymentMethod ?? "",
      })),
      activeUntil: subs.length > 0 ? subs[0].expiresAt : null,
    };
  },
});

// ---------------------------------------------------------------- admin queries

// كل بيانات لوحة المدير في استعلام واحد: الإعدادات، الباقات، الاشتراكات،
// الطلاب، طلبات الاشتراك، طلبات كلمة السر، وسجل العمليات.
export const adminOverview = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const settings = await settingsFor(ctx);
    const plans = await ctx.db.query("plans").collect();
    const subs = await ctx.db.query("subscriptions").collect();
    const users = await ctx.db.query("users").collect();
    const requests = await ctx.db.query("subscriptionRequests").collect();
    const resetReqs = await ctx.db
      .query("passwordResetRequests")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .collect();
    const auditRows = await ctx.db.query("auditLog").withIndex("by_created").order("desc").take(120);
    const attempts = await ctx.db.query("quizAttempts").collect();
    const userById = new Map(users.map((u) => [u._id, u]));
    const refCounts = new Map<string, number>();
    for (const u of users) {
      if (u.referredBy) refCounts.set(u.referredBy, (refCounts.get(u.referredBy) ?? 0) + 1);
    }
    const discounts = await ctx.db.query("discountCodes").collect();

    const studentOf = (userId: Id<"users">) => {
      const u = userById.get(userId);
      return {
        name: u?.name ?? null,
        username: u?.username ?? null,
        phone: u?.phone ?? null,
      };
    };

    const requestRows = await Promise.all(
      requests
        .sort((a, b) => {
          const ap = a.status === "pending" ? 0 : 1;
          const bp = b.status === "pending" ? 0 : 1;
          if (ap !== bp) return ap - bp;
          return b.createdAt - a.createdAt;
        })
        .map(async (r) => ({
          _id: r._id,
          userId: r.userId,
          title: r.title,
          price: r.price,
          durationDays: r.durationDays,
          lessonSlugs: r.lessonSlugs,
          quizSlugs: r.quizSlugs,
          paymentMethod: r.paymentMethod ?? "",
          note: r.note ?? "",
          adminNote: r.adminNote ?? "",
          status: r.status,
          createdAt: r.createdAt,
          reviewedAt: r.reviewedAt ?? null,
          screenshotUrl: r.screenshotId ? await ctx.storage.getUrl(r.screenshotId) : null,
          student: studentOf(r.userId),
        })),
    );

    return {
      settings,
      plans: plans
        .sort((a, b) => a.order - b.order)
        .map((p) => ({
          _id: p._id,
          title: p.title,
          description: p.description ?? "",
          price: p.price,
          durationDays: p.durationDays,
          lessonSlugs: p.lessonSlugs,
          quizSlugs: p.quizSlugs,
          active: p.active,
          order: p.order,
        })),
      subscriptions: subs
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((s) => ({
          _id: s._id,
          userId: s.userId,
          title: s.title,
          price: s.price,
          durationDays: s.durationDays,
          startsAt: s.startsAt,
          expiresAt: s.expiresAt,
          lessonSlugs: s.lessonSlugs,
          quizSlugs: s.quizSlugs,
          paymentMethod: s.paymentMethod ?? "",
          note: s.note ?? "",
          createdAt: s.createdAt,
          student: studentOf(s.userId),
        })),
      students: users
        .map((u) => ({
          _id: u._id,
          name: u.name ?? null,
          username: u.username ?? null,
          phone: u.phone ?? null,
          email: u.email ?? null,
          role: u.role,
          blocked: Boolean(u.blocked),
          referralCode: u.referralCode ?? null,
          referredByName: u.referredBy ? (userById.get(u.referredBy)?.name ?? null) : null,
          referrals: refCounts.get(u._id) ?? 0,
          createdAt: u.createdAt ?? null,
        }))
        .sort((a, b) => (a.name ?? "").localeCompare(b.name ?? "", "ar")),
      discountCodes: discounts
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((d) => ({
          _id: d._id,
          code: d.code,
          percent: d.percent,
          active: d.active,
          maxUses: d.maxUses ?? null,
          uses: d.uses,
          expiresAt: d.expiresAt ?? null,
          note: d.note ?? "",
          createdAt: d.createdAt,
        })),
      requests: requestRows,
      resetRequests: resetReqs
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((r) => ({
          _id: r._id,
          userId: r.userId,
          createdAt: r.createdAt,
          student: studentOf(r.userId),
        })),
      auditLog: auditRows.map((a) => ({
        _id: a._id,
        action: a.action,
        details: a.details,
        createdAt: a.createdAt,
        adminName: userById.get(a.adminId)?.name ?? null,
      })),
      stats: {
        attempts: attempts.length,
        pendingRequests: requests.filter((r) => r.status === "pending").length,
        pendingResets: resetReqs.length,
      },
    };
  },
});

// ---------------------------------------------------------------- admin mutations

// إنشاء باقة جديدة أو تعديل باقة موجودة.
export const savePlan = mutation({
  args: {
    id: v.optional(v.id("plans")),
    title: v.string(),
    description: v.optional(v.string()),
    price: v.number(),
    durationDays: v.number(),
    lessonSlugs: v.array(v.string()),
    quizSlugs: v.array(v.string()),
    active: v.boolean(),
  },
  handler: async (ctx, args): Promise<{ ok: true; id: Id<"plans"> } | Fail> => {
    const admin = await requireAdmin(ctx);
    const title = args.title.trim();
    if (title.length < 2 || title.length > 80) return { ok: false, error: "INVALID_TITLE" };
    const lessonSlugs = cleanSlugs(args.lessonSlugs);
    const quizSlugs = cleanSlugs(args.quizSlugs);
    if (!lessonSlugs || !quizSlugs) return { ok: false, error: "INVALID_SLUG" };
    if (lessonSlugs.length + quizSlugs.length === 0) return { ok: false, error: "NO_ITEMS" };
    if (!isValidPrice(args.price)) return { ok: false, error: "INVALID_PRICE" };
    if (!isValidDuration(args.durationDays)) return { ok: false, error: "INVALID_DURATION" };
    const now = Date.now();
    const price = Math.round(args.price * 100) / 100;
    const description = cleanText(args.description, 400);

    if (args.id !== undefined) {
      const existing = await ctx.db.get("plans", args.id);
      if (!existing) return { ok: false, error: "NOT_FOUND" };
      await ctx.db.patch(existing._id, {
        title,
        description,
        price,
        durationDays: args.durationDays,
        lessonSlugs,
        quizSlugs,
        active: args.active,
        updatedAt: now,
      });
      await writeAudit(ctx, admin._id, "تعديل باقة", `${title} — ${price} ج.م`);
      return { ok: true, id: existing._id };
    }

    const all = await ctx.db.query("plans").collect();
    const order = all.reduce((m, p) => Math.max(m, p.order), 0) + 1;
    const id = await ctx.db.insert("plans", {
      title,
      description,
      price,
      durationDays: args.durationDays,
      lessonSlugs,
      quizSlugs,
      active: args.active,
      order,
      createdAt: now,
      updatedAt: now,
    });
    await writeAudit(ctx, admin._id, "إنشاء باقة", `${title} — ${price} ج.م`);
    return { ok: true, id };
  },
});

export const deletePlan = mutation({
  args: { id: v.id("plans") },
  handler: async (ctx, args): Promise<{ ok: true } | Fail> => {
    const admin = await requireAdmin(ctx);
    const existing = await ctx.db.get("plans", args.id);
    if (!existing) return { ok: false, error: "NOT_FOUND" };
    await ctx.db.delete(existing._id);
    await writeAudit(ctx, admin._id, "حذف باقة", existing.title);
    return { ok: true };
  },
});

// منح اشتراك لطالب: يحدد المدير الطالب والمبلغ والمدة والدروس والاختبارات.
// عند التجديد يمكن بدء المدة الجديدة من تاريخ انتهاء الاشتراك الحالي.
export const grantSubscription = mutation({
  args: {
    userId: v.id("users"),
    planId: v.optional(v.id("plans")),
    title: v.string(),
    price: v.number(),
    durationDays: v.number(),
    lessonSlugs: v.array(v.string()),
    quizSlugs: v.array(v.string()),
    paymentMethod: v.optional(v.string()),
    note: v.optional(v.string()),
    startAfterCurrent: v.optional(v.boolean()),
  },
  handler: async (ctx, args): Promise<{ ok: true; id: Id<"subscriptions"> } | Fail> => {
    const admin = await requireAdmin(ctx);
    const res = await insertSubscription(ctx, {
      userId: args.userId,
      adminId: admin._id,
      planId: args.planId,
      title: args.title,
      price: args.price,
      durationDays: args.durationDays,
      lessonSlugs: args.lessonSlugs,
      quizSlugs: args.quizSlugs,
      paymentMethod: args.paymentMethod,
      note: args.note,
      startAfterCurrent: args.startAfterCurrent,
    });
    if (!res.ok) return res;
    const student = await ctx.db.get("users", args.userId);
    await writeAudit(
      ctx,
      admin._id,
      "منح اشتراك",
      `${args.title.trim()} لـ ${student?.name ?? "طالب"} — ${args.durationDays} يومًا`,
    );
    return res;
  },
});

// تمديد اشتراك بعدد أيام (يبدأ من تاريخ الانتهاء الحالي أو من الآن إن كان منتهيًا).
export const extendSubscription = mutation({
  args: { id: v.id("subscriptions"), days: v.number() },
  handler: async (ctx, args): Promise<{ ok: true } | Fail> => {
    const admin = await requireAdmin(ctx);
    if (!Number.isInteger(args.days) || args.days < 1 || args.days > 365) {
      return { ok: false, error: "INVALID_DURATION" };
    }
    const sub = await ctx.db.get("subscriptions", args.id);
    if (!sub) return { ok: false, error: "NOT_FOUND" };
    const now = Date.now();
    const base = sub.expiresAt > now ? sub.expiresAt : now;
    await ctx.db.patch(sub._id, {
      expiresAt: base + args.days * DAY_MS,
      durationDays: sub.durationDays + args.days,
    });
    await writeAudit(ctx, admin._id, "تمديد اشتراك", `${sub.title} — +${args.days} يوم`);
    return { ok: true };
  },
});

// إنهاء اشتراك فورًا (يبقى السجل في المالية).
export const cancelSubscription = mutation({
  args: { id: v.id("subscriptions") },
  handler: async (ctx, args): Promise<{ ok: true } | Fail> => {
    const admin = await requireAdmin(ctx);
    const sub = await ctx.db.get("subscriptions", args.id);
    if (!sub) return { ok: false, error: "NOT_FOUND" };
    const now = Date.now();
    if (sub.expiresAt > now) {
      await ctx.db.patch(sub._id, { expiresAt: now });
    }
    await writeAudit(ctx, admin._id, "إنهاء اشتراك", sub.title);
    return { ok: true };
  },
});

// حذف سجل اشتراك (تصحيح خطأ إدخال).
export const deleteSubscription = mutation({
  args: { id: v.id("subscriptions") },
  handler: async (ctx, args): Promise<{ ok: true } | Fail> => {
    const admin = await requireAdmin(ctx);
    const sub = await ctx.db.get("subscriptions", args.id);
    if (!sub) return { ok: false, error: "NOT_FOUND" };
    await ctx.db.delete(sub._id);
    await writeAudit(ctx, admin._id, "حذف سجل اشتراك", `${sub.title} — ${sub.price} ج.م`);
    return { ok: true };
  },
});

// إعدادات النظام: تشغيل/إيقاف الدفع + الدروس والاختبارات المجانية + نص الاشتراك.
export const updateSettings = mutation({
  args: {
    paywallEnabled: v.boolean(),
    freeLessonSlugs: v.array(v.string()),
    freeQuizSlugs: v.array(v.string()),
    subscribeNote: v.string(),
  },
  handler: async (ctx, args): Promise<{ ok: true } | Fail> => {
    const admin = await requireAdmin(ctx);
    const freeLessonSlugs = cleanSlugs(args.freeLessonSlugs);
    const freeQuizSlugs = cleanSlugs(args.freeQuizSlugs);
    if (!freeLessonSlugs || !freeQuizSlugs) return { ok: false, error: "INVALID_SLUG" };
    const subscribeNote = args.subscribeNote.trim().slice(0, 600);
    const now = Date.now();
    const existing = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", SETTINGS_KEY))
      .unique();
    const patch = {
      paywallEnabled: args.paywallEnabled,
      freeLessonSlugs,
      freeQuizSlugs,
      subscribeNote,
      updatedAt: now,
    };
    if (existing) {
      await ctx.db.patch(existing._id, patch);
    } else {
      await ctx.db.insert("settings", { key: SETTINGS_KEY, ...patch });
    }
    await writeAudit(
      ctx,
      admin._id,
      "تعديل الإعدادات",
      args.paywallEnabled ? "النظام المدفوع: مفعّل" : "النظام المدفوع: متوقف",
    );
    return { ok: true };
  },
});

