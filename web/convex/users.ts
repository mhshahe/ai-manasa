import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { internalMutation, query, mutation } from "./_generated/server";
import { normalizePhone } from "./phone";

const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type ProfileError =
  | "NOT_SIGNED_IN"
  | "INVALID_NAME"
  | "INVALID_USERNAME"
  | "INVALID_PHONE"
  | "INVALID_EMAIL"
  | "PHONE_TAKEN"
  | "USERNAME_TAKEN"
  | "EMAIL_TAKEN";

// يُنادى من Convex Auth عند أول تسجيل باسم مستخدم/كلمة سر: ننشئ سجلًا جديدًا
// (نوع الحساب student) ثم تُحفظ بياناته عبر users.completeProfile.
export const createUser = internalMutation({
  args: {
    method: v.union(
      v.object({
        name: v.literal("usernamePassword"),
        profile: v.object({}),
      }),
    ),
  },
  returns: v.id("users"),
  handler: async (ctx) => {
    const id = await ctx.db.insert("users", {
      role: "student",
      createdAt: Date.now(),
    });
    // كود إحالة فريد لكل طالب، مبني على آخر أحرف من معرّفه.
    const tail = id.replace(/[^a-zA-Z0-9]/g, "").slice(-6).toUpperCase();
    await ctx.db.patch(id, { referralCode: `M${tail}` });
    return id;
  },
});

// استكمال/تعديل الملف الشخصي للمستخدم المسجَّل.
export const completeProfile = mutation({
  args: {
    name: v.string(),
    username: v.optional(v.string()),
    phone: v.string(),
    email: v.optional(v.string()),
    referralCode: v.optional(v.string()),
  },
  handler: async (
    ctx,
    args,
  ): Promise<{ ok: true } | { ok: false; error: ProfileError }> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return { ok: false, error: "NOT_SIGNED_IN" };
    const user = await ctx.db.get("users", userId);
    if (!user) return { ok: false, error: "NOT_SIGNED_IN" };

    const name = args.name.trim();
    if (name.length < 2 || name.length > 80) {
      return { ok: false, error: "INVALID_NAME" };
    }

    let username: string | undefined;
    if (args.username !== undefined && args.username.trim() !== "") {
      username = args.username.trim().toLowerCase();
      // اسم المستخدم لا يكون على شكل رقم تليفون (حتى لا يلتبس الدخول بالرقم).
      if (!USERNAME_RE.test(username) || normalizePhone(username) !== null) {
        return { ok: false, error: "INVALID_USERNAME" };
      }
      const owner = await ctx.db
        .query("users")
        .withIndex("by_username", (q) => q.eq("username", username!))
        .first();
      if (owner && owner._id !== userId) {
        return { ok: false, error: "USERNAME_TAKEN" };
      }
    }

    const phone = normalizePhone(args.phone);
    if (!phone) return { ok: false, error: "INVALID_PHONE" };
    const phoneOwner = await ctx.db
      .query("users")
      .withIndex("by_phone", (q) => q.eq("phone", phone))
      .first();
    if (phoneOwner && phoneOwner._id !== userId) {
      return { ok: false, error: "PHONE_TAKEN" };
    }

    let email: string | undefined;
    if (args.email && args.email.trim() !== "") {
      email = args.email.trim().toLowerCase();
      if (!EMAIL_RE.test(email)) return { ok: false, error: "INVALID_EMAIL" };
      const emailOwner = await ctx.db
        .query("users")
        .withIndex("by_email", (q) => q.eq("email", email!))
        .first();
      if (emailOwner && emailOwner._id !== userId) {
        return { ok: false, error: "EMAIL_TAKEN" };
      }
    }

    // كود الإحالة (اختياري): يُحفظ مرة واحدة فقط ولا يؤثر على نجاح التسجيل.
    let referredBy: typeof user.referredBy;
    if (args.referralCode && args.referralCode.trim() !== "" && !user.referredBy) {
      const refCode = args.referralCode.trim().toUpperCase();
      if (refCode !== (user.referralCode ?? "")) {
        const referrer = await ctx.db
          .query("users")
          .withIndex("by_referral_code", (q) => q.eq("referralCode", refCode))
          .first();
        if (referrer && referrer._id !== user._id) referredBy = referrer._id;
      }
    }

    await ctx.db.patch(user._id, {
      name,
      ...(username !== undefined ? { username } : {}),
      phone,
      ...(email !== undefined ? { email } : {}),
      ...(referredBy !== undefined ? { referredBy, referredAt: Date.now() } : {}),
    });
    return { ok: true };
  },
});

// هل رقم التليفون متاح؟ (فحص مبكر قبل إنشاء الحساب)
export const isPhoneAvailable = query({
  args: { phone: v.string() },
  handler: async (ctx, args) => {
    const phone = normalizePhone(args.phone);
    if (!phone) return false;
    const owner = await ctx.db
      .query("users")
      .withIndex("by_phone", (q) => q.eq("phone", phone))
      .first();
    return owner === null;
  },
});

// يحوّل ما يكتبه الطالب في الدخول (اسم مستخدم أو رقم تليفون) إلى اسم المستخدم
// المخزَّن في مكوّن أسماء المستخدمين، لتتم المصادقة عبر signInWithUsernamePassword.
export const usernameForLogin = query({
  args: { identifier: v.string() },
  handler: async (ctx, args) => {
    const raw = args.identifier.trim();
    if (!raw) return null;
    const phone = normalizePhone(raw);
    if (phone) {
      const owner = await ctx.db
        .query("users")
        .withIndex("by_phone", (q) => q.eq("phone", phone))
        .first();
      return owner?.username ?? null;
    }
    return raw.toLowerCase();
  },
});

// بيانات المستخدم الحالي (أو null إذا لم يكن مسجّل الدخول).
export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    return await ctx.db.get("users", userId);
  },
});

// عدد الطلاب الذين سجّلوا بكود إحالة المستخدم الحالي.
export const myReferrals = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return { count: 0 };
    const rows = await ctx.db
      .query("users")
      .withIndex("by_referred_by", (q) => q.eq("referredBy", userId))
      .collect();
    return { count: rows.length };
  },
});

// قائمة المستخدمين — للمدير فقط.
export const listStudents = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const me = await ctx.db.get("users", userId);
    if (!me || me.role !== "admin") return null;
    const users = await ctx.db.query("users").collect();
    return users.map((u) => ({
      _id: u._id,
      name: u.name ?? null,
      username: u.username ?? null,
      phone: u.phone ?? null,
      email: u.email ?? null,
      role: u.role,
      createdAt: u.createdAt ?? null,
    }));
  },
});
