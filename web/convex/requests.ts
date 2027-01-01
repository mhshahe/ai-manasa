import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { components } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { resolveDiscount } from "./discounts";
import { normalizePhone } from "./phone";
import {
  cleanText,
  insertSubscription,
  requireAdmin,
  requireSignedIn,
  writeAudit,
  type Fail,
} from "./shared";

// طلبات الاشتراك (مع صورة إثبات الدفع) وطلبات «نسيت كلمة السر».

const MAX_PENDING_REQUESTS = 3;
const PAYMENT_METHODS = ["نقدي", "فودافون كاش", "إنستاباي", "تحويل بنكي", "أخرى"];

// ---------------------------------------------------------------- student side

// رابط رفع صورة إثبات الدفع إلى مخزن Convex.
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireSignedIn(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

// إرسال طلب اشتراك بباقة منشورة (تُحفظ لقطة من قيم الباقة وقت الطلب).
export const createRequest = mutation({
  args: {
    planId: v.id("plans"),
    paymentMethod: v.string(),
    note: v.optional(v.string()),
    discountCode: v.optional(v.string()),
    screenshotId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args): Promise<{ ok: true; id: Id<"subscriptionRequests"> } | Fail> => {
    const me = await requireSignedIn(ctx);
    if (me.blocked) return { ok: false, error: "BLOCKED" };

    const plan = await ctx.db.get("plans", args.planId);
    if (!plan || !plan.active) return { ok: false, error: "PLAN_NOT_FOUND" };

    const pending = await ctx.db
      .query("subscriptionRequests")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .collect();
    if (pending.filter((r) => r.status === "pending").length >= MAX_PENDING_REQUESTS) {
      return { ok: false, error: "TOO_MANY_PENDING" };
    }

    if (!PAYMENT_METHODS.includes(args.paymentMethod)) {
      return { ok: false, error: "INVALID_PAYMENT_METHOD" };
    }
    let screenshotId: Id<"_storage"> | undefined;
    if (args.screenshotId !== undefined) {
      const file = await ctx.db.system.get("_storage", args.screenshotId);
      if (!file) return { ok: false, error: "INVALID_SCREENSHOT" };
      // صور فقط وبحجم معقول (10 ميجابايت).
      if (!(file.contentType ?? "").startsWith("image/") || file.size > 10 * 1024 * 1024) {
        return { ok: false, error: "INVALID_SCREENSHOT" };
      }
      screenshotId = args.screenshotId;
    }

    // كود الخصم (اختياري): يُتحقق منه على الخادم ويُطبَّق على السعر.
    let price = plan.price;
    let discountCode: string | undefined;
    let discountPercent: number | undefined;
    if (args.discountCode !== undefined && args.discountCode.trim() !== "") {
      const d = await resolveDiscount(ctx, args.discountCode);
      if (!d.ok) return { ok: false, error: d.error };
      discountCode = d.code;
      discountPercent = d.percent;
      price = Math.round(plan.price * (100 - d.percent)) / 100;
      price = Math.round(price * 100) / 100;
    }

    const id = await ctx.db.insert("subscriptionRequests", {
      userId: me._id,
      planId: plan._id,
      title: plan.title,
      price,
      durationDays: plan.durationDays,
      lessonSlugs: plan.lessonSlugs,
      quizSlugs: plan.quizSlugs,
      paymentMethod: args.paymentMethod,
      note: cleanText(args.note, 300),
      discountCode,
      discountPercent,
      screenshotId,
      status: "pending",
      createdAt: Date.now(),
    });
    return { ok: true, id };
  },
});

// طلبات الاشتراك الخاصة بالمستخدم الحالي (الأحدث أولًا).
export const myRequests = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return [];
    const rows = await ctx.db
      .query("subscriptionRequests")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(20);
    return rows.map((r) => ({
      _id: r._id,
      planId: r.planId ?? null,
      title: r.title,
      price: r.price,
      durationDays: r.durationDays,
      paymentMethod: r.paymentMethod ?? "",
      discountCode: r.discountCode ?? "",
      discountPercent: r.discountPercent ?? 0,
      status: r.status,
      adminNote: r.adminNote ?? "",
      createdAt: r.createdAt,
      reviewedAt: r.reviewedAt ?? null,
    }));
  },
});

// «نسيت كلمة السر»: يحفظ الطلب فقط إذا تطابق اسم المستخدم مع رقم التليفون المسجَّل،
// ويعيد نفس النتيجة دائمًا حتى لا نكشف من له حساب ومن ليس له.
export const requestPasswordReset = mutation({
  args: { username: v.string(), phone: v.string() },
  handler: async (ctx, args): Promise<{ ok: true }> => {
    const username = args.username.trim().toLowerCase();
    const phone = normalizePhone(args.phone);
    if (!/^[a-z0-9_]{3,20}$/.test(username) || !phone) return { ok: true };
    const owner = await ctx.db
      .query("users")
      .withIndex("by_username", (q) => q.eq("username", username))
      .first();
    if (!owner || owner.phone !== phone || owner.blocked) return { ok: true };
    const prev = await ctx.db
      .query("passwordResetRequests")
      .withIndex("by_user", (q) => q.eq("userId", owner._id))
      .collect();
    const pendingCount = prev.filter((r) => r.status === "pending").length;
    if (pendingCount >= 3) return { ok: true };
    await ctx.db.insert("passwordResetRequests", {
      userId: owner._id,
      username,
      phone,
      status: "pending",
      createdAt: Date.now(),
    });
    return { ok: true };
  },
});

// ---------------------------------------------------------------- admin side

// الموافقة على طلب: إنشاء اشتراك من لقطة الطلب ثم تعليم الطلب «مقبول».
export const approveRequest = mutation({
  args: { id: v.id("subscriptionRequests"), startAfterCurrent: v.optional(v.boolean()) },
  handler: async (ctx, args): Promise<{ ok: true; subscriptionId: Id<"subscriptions"> } | Fail> => {
    const admin = await requireAdmin(ctx);
    const req = await ctx.db.get("subscriptionRequests", args.id);
    if (!req) return { ok: false, error: "NOT_FOUND" };
    if (req.status !== "pending") return { ok: false, error: "ALREADY_REVIEWED" };

    const res = await insertSubscription(ctx, {
      userId: req.userId,
      adminId: admin._id,
      planId: req.planId,
      title: req.title,
      price: req.price,
      durationDays: req.durationDays,
      lessonSlugs: req.lessonSlugs,
      quizSlugs: req.quizSlugs,
      paymentMethod: req.paymentMethod,
      note: req.note,
      startAfterCurrent: args.startAfterCurrent,
    });
    if (!res.ok) return res;

    // احتساب استخدام كود الخصم مرة واحدة (وقت الموافقة وليس وقت الطلب فقط).
    if (req.discountCode) {
      const codeRow = await ctx.db
        .query("discountCodes")
        .withIndex("by_code", (q) => q.eq("code", req.discountCode!))
        .unique();
      if (codeRow) {
        await ctx.db.patch(codeRow._id, {
          uses: codeRow.uses + 1,
          updatedAt: Date.now(),
        });
      }
    }

    await ctx.db.patch(req._id, {
      status: "approved",
      reviewedBy: admin._id,
      reviewedAt: Date.now(),
    });
    const student = await ctx.db.get("users", req.userId);
    await writeAudit(
      ctx,
      admin._id,
      "قبول طلب اشتراك",
      `${req.title} لـ ${student?.name ?? "طالب"} — ${req.price} ج.م${
        req.discountCode ? ` (خصم ${req.discountPercent ?? 0}% بكود ${req.discountCode})` : ""
      }`,
    );
    return { ok: true, subscriptionId: res.id };
  },
});

// رفض طلب مع سبب اختياري يظهر للطالب.
export const rejectRequest = mutation({
  args: { id: v.id("subscriptionRequests"), reason: v.optional(v.string()) },
  handler: async (ctx, args): Promise<{ ok: true } | Fail> => {
    const admin = await requireAdmin(ctx);
    const req = await ctx.db.get("subscriptionRequests", args.id);
    if (!req) return { ok: false, error: "NOT_FOUND" };
    if (req.status !== "pending") return { ok: false, error: "ALREADY_REVIEWED" };
    await ctx.db.patch(req._id, {
      status: "rejected",
      adminNote: cleanText(args.reason, 200),
      reviewedBy: admin._id,
      reviewedAt: Date.now(),
    });
    const student = await ctx.db.get("users", req.userId);
    await writeAudit(
      ctx,
      admin._id,
      "رفض طلب اشتراك",
      `${req.title} — ${student?.name ?? "طالب"}`,
    );
    return { ok: true };
  },
});

// إعادة تعيين كلمة سر طالب بواسطة المدير (للطلاب الذين نسوا كلمة السر).
// يستخدم دالة تعيين كلمة السر الداخلية لمكوّن كلمة السر في Convex Auth.
export const adminResetPassword = mutation({
  args: { userId: v.id("users"), newPassword: v.string() },
  handler: async (ctx, args): Promise<{ ok: true } | Fail> => {
    const admin = await requireAdmin(ctx);
    const target = await ctx.db.get("users", args.userId);
    if (!target) return { ok: false, error: "STUDENT_NOT_FOUND" };
    if (target.role === "admin" && target._id !== admin._id) {
      return { ok: false, error: "FORBIDDEN" };
    }
    const pass = args.newPassword;
    if (pass.length < 10 || pass.length > 128) return { ok: false, error: "PASSWORD_LENGTH" };
    if (pass.trim() !== pass) return { ok: false, error: "PASSWORD_WHITESPACE" };

    let result: { success: boolean; userError?: { error: string } };
    try {
      result = await ctx.runMutation(
        components.authPassword.public._internal_dangerous_setPassword,
        { userId: target._id, password: pass, minimumLength: 10 },
      );
    } catch {
      return { ok: false, error: "RESET_FAILED" };
    }
    if (!result.success) {
      const code = result.userError?.error ?? "";
      if (code === "PASSWORD_TOO_COMMON") return { ok: false, error: "PASSWORD_TOO_COMMON" };
      if (code === "PASSWORD_TOO_SHORT") return { ok: false, error: "PASSWORD_LENGTH" };
      if (code === "PASSWORD_HAS_SURROUNDING_WHITESPACE") {
        return { ok: false, error: "PASSWORD_WHITESPACE" };
      }
      return { ok: false, error: "RESET_FAILED" };
    }

    // إغلاق طلبات «نسيت كلمة السر» المعلّقة لهذا الطالب.
    const pending = await ctx.db
      .query("passwordResetRequests")
      .withIndex("by_user", (q) => q.eq("userId", target._id))
      .collect();
    for (const r of pending) {
      if (r.status === "pending") {
        await ctx.db.patch(r._id, { status: "done", doneAt: Date.now() });
      }
    }
    await writeAudit(
      ctx,
      admin._id,
      "إعادة تعيين كلمة سر",
      `${target.name ?? target.username ?? "طالب"}`,
    );
    return { ok: true };
  },
});
