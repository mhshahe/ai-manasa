import { getAuthUserId } from "@convex-dev/auth/server";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";

// دوال مشتركة بين وحدات الخادم: الإعدادات، الصلاحيات، الاشتراكات، سجل العمليات.

export const SETTINGS_KEY = "main";
export const DEFAULT_FREE_LESSONS = ["1-1"];
export const DEFAULT_FREE_QUIZZES = ["1-1"];
export const SLUG_RE = /^\d-\d$/;
export const DAY_MS = 24 * 60 * 60 * 1000;
export const MAX_ITEMS = 60;
export const MIN_PASSWORD_LENGTH = 10;
export const MAX_PASSWORD_LENGTH = 128;

export type Fail = { ok: false; error: string };

// تنظيف رموز الدروس/الاختبارات: إزالة التكرار، رفض الرموز غير الصحيحة.
export function cleanSlugs(list: string[]): string[] | null {
  const out: string[] = [];
  for (const raw of list) {
    const s = raw.trim();
    if (out.includes(s)) continue;
    if (!SLUG_RE.test(s)) return null;
    out.push(s);
  }
  return out.length > MAX_ITEMS ? null : out;
}

export function cleanText(value: string | undefined, max: number): string | undefined {
  if (value === undefined) return undefined;
  const s = value.trim();
  if (s.length === 0) return undefined;
  return s.slice(0, max);
}

export function isValidPrice(price: number): boolean {
  return Number.isFinite(price) && price >= 0 && price <= 1_000_000;
}

export function isValidDuration(days: number): boolean {
  return Number.isInteger(days) && days >= 1 && days <= 3650;
}

export async function requireSignedIn(ctx: QueryCtx | MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) throw new Error("NOT_SIGNED_IN");
  const me = await ctx.db.get("users", userId);
  if (!me) throw new Error("NOT_SIGNED_IN");
  return me;
}

export async function requireAdmin(ctx: QueryCtx | MutationCtx) {
  const me = await requireSignedIn(ctx);
  if (me.role !== "admin") throw new Error("FORBIDDEN");
  return me;
}

export async function settingsFor(ctx: QueryCtx) {
  const doc = await ctx.db
    .query("settings")
    .withIndex("by_key", (q) => q.eq("key", SETTINGS_KEY))
    .unique();
  return {
    paywallEnabled: doc?.paywallEnabled ?? false,
    freeLessonSlugs: doc?.freeLessonSlugs ?? DEFAULT_FREE_LESSONS,
    freeQuizSlugs: doc?.freeQuizSlugs ?? DEFAULT_FREE_QUIZZES,
    subscribeNote: doc?.subscribeNote ?? "",
  };
}

export async function activeSubsFor(ctx: QueryCtx, userId: Id<"users">) {
  const now = Date.now();
  const subs = await ctx.db
    .query("subscriptions")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();
  return subs.filter((s) => s.expiresAt > now).sort((a, b) => b.expiresAt - a.expiresAt);
}

// تسجيل عملية إدارية في سجل التدقيق (لا يفشل العملية الأصلية أبدًا).
export async function writeAudit(
  ctx: MutationCtx,
  adminId: Id<"users">,
  action: string,
  details: string,
) {
  await ctx.db.insert("auditLog", {
    adminId,
    action,
    details: details.slice(0, 400),
    createdAt: Date.now(),
  });
}

export type SubscriptionInput = {
  userId: Id<"users">;
  adminId: Id<"users">;
  planId?: Id<"plans">;
  title: string;
  price: number;
  durationDays: number;
  lessonSlugs: string[];
  quizSlugs: string[];
  paymentMethod?: string;
  note?: string;
  startAfterCurrent?: boolean;
};

// التحقق من بيانات الاشتراك ثم إدخاله — تُستخدم عند المنح اليدوي وعند الموافقة على طلب.
export async function insertSubscription(
  ctx: MutationCtx,
  input: SubscriptionInput,
): Promise<{ ok: true; id: Id<"subscriptions"> } | Fail> {
  const student = await ctx.db.get("users", input.userId);
  if (!student) return { ok: false, error: "STUDENT_NOT_FOUND" };
  const title = input.title.trim();
  if (title.length < 2 || title.length > 80) return { ok: false, error: "INVALID_TITLE" };
  const lessonSlugs = cleanSlugs(input.lessonSlugs);
  const quizSlugs = cleanSlugs(input.quizSlugs);
  if (!lessonSlugs || !quizSlugs) return { ok: false, error: "INVALID_SLUG" };
  if (lessonSlugs.length + quizSlugs.length === 0) return { ok: false, error: "NO_ITEMS" };
  if (!isValidPrice(input.price)) return { ok: false, error: "INVALID_PRICE" };
  if (!isValidDuration(input.durationDays)) return { ok: false, error: "INVALID_DURATION" };

  const now = Date.now();
  let startsAt = now;
  if (input.startAfterCurrent) {
    const active = await activeSubsFor(ctx, input.userId);
    if (active.length > 0) startsAt = active[0].expiresAt;
  }
  const expiresAt = startsAt + input.durationDays * DAY_MS;

  let planId: Id<"plans"> | undefined;
  if (input.planId !== undefined) {
    const plan = await ctx.db.get("plans", input.planId);
    if (plan) planId = plan._id;
  }

  const id = await ctx.db.insert("subscriptions", {
    userId: input.userId,
    planId,
    title,
    price: Math.round(input.price * 100) / 100,
    durationDays: input.durationDays,
    startsAt,
    expiresAt,
    lessonSlugs,
    quizSlugs,
    paymentMethod: cleanText(input.paymentMethod, 40),
    note: cleanText(input.note, 300),
    createdBy: input.adminId,
    createdAt: now,
  });
  return { ok: true, id };
}
