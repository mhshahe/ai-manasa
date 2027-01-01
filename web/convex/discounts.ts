import { v } from "convex/values";
import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireAdmin, writeAudit, type Fail } from "./shared";

// أكواد الخصم: يكتبها المدير، ويستخدمها الطالب عند إرسال طلب الاشتراك
// (تُطبَّق نسبة الخصم على سعر الباقة، والتحقق دائمًا على الخادم).

const CODE_RE = /^[A-Z0-9_-]{3,24}$/;

export function cleanCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export type DiscountResult =
  | { ok: true; code: string; percent: number; id: string }
  | { ok: false; error: "INVALID_CODE" | "CODE_INACTIVE" | "CODE_EXPIRED" | "CODE_USED_UP" };

// التحقق من كود خصم (يُستخدم في طلب الاشتراك وفي واجهة الأسعار).
export async function resolveDiscount(ctx: QueryCtx, raw: string): Promise<DiscountResult> {
  const code = cleanCode(raw);
  if (!CODE_RE.test(code)) return { ok: false, error: "INVALID_CODE" };
  const row = await ctx.db
    .query("discountCodes")
    .withIndex("by_code", (q) => q.eq("code", code))
    .unique();
  if (!row) return { ok: false, error: "INVALID_CODE" };
  if (!row.active) return { ok: false, error: "CODE_INACTIVE" };
  if (row.expiresAt !== undefined && row.expiresAt <= Date.now()) {
    return { ok: false, error: "CODE_EXPIRED" };
  }
  if (row.maxUses !== undefined && row.uses >= row.maxUses) {
    return { ok: false, error: "CODE_USED_UP" };
  }
  return { ok: true, code: row.code, percent: row.percent, id: row._id };
}

// فحص كود من صفحة الأسعار (قبل إرسال الطلب).
export const validateDiscount = query({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    const res = await resolveDiscount(ctx, args.code);
    if (!res.ok) return { ok: false as const, error: res.error };
    return { ok: true as const, code: res.code, percent: res.percent };
  },
});

// قائمة الأكواد — للمدير فقط.
export const listDiscounts = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("discountCodes").collect();
    return rows
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((r) => ({
        _id: r._id,
        code: r.code,
        percent: r.percent,
        active: r.active,
        maxUses: r.maxUses ?? null,
        uses: r.uses,
        expiresAt: r.expiresAt ?? null,
        note: r.note ?? "",
        createdAt: r.createdAt,
      }));
  },
});

// إنشاء/تعديل كود خصم.
export const saveDiscount = mutation({
  args: {
    id: v.optional(v.id("discountCodes")),
    code: v.string(),
    percent: v.number(),
    active: v.boolean(),
    maxUses: v.optional(v.number()),
    expiresAt: v.optional(v.number()),
    note: v.optional(v.string()),
  },
  handler: async (
    ctx,
    args,
  ): Promise<{ ok: true; id: string } | Fail> => {
    const admin = await requireAdmin(ctx);
    const code = cleanCode(args.code);
    if (!CODE_RE.test(code)) return { ok: false, error: "INVALID_CODE" };
    if (!Number.isInteger(args.percent) || args.percent < 1 || args.percent > 100) {
      return { ok: false, error: "INVALID_PERCENT" };
    }
    if (
      args.maxUses !== undefined &&
      (!Number.isInteger(args.maxUses) || args.maxUses < 1 || args.maxUses > 100000)
    ) {
      return { ok: false, error: "INVALID_MAX_USES" };
    }
    if (args.expiresAt !== undefined && (!Number.isFinite(args.expiresAt) || args.expiresAt < 0)) {
      return { ok: false, error: "INVALID_EXPIRY" };
    }
    const owner = await ctx.db
      .query("discountCodes")
      .withIndex("by_code", (q) => q.eq("code", code))
      .unique();
    if (owner && owner._id !== args.id) return { ok: false, error: "CODE_TAKEN" };
    const now = Date.now();
    const note = args.note?.trim().slice(0, 120) || undefined;

    if (args.id !== undefined) {
      const existing = await ctx.db.get("discountCodes", args.id);
      if (!existing) return { ok: false, error: "NOT_FOUND" };
      await ctx.db.patch(existing._id, {
        code,
        percent: args.percent,
        active: args.active,
        maxUses: args.maxUses,
        expiresAt: args.expiresAt,
        note,
        updatedAt: now,
      });
      await writeAudit(
        ctx,
        admin._id,
        "تعديل كود خصم",
        `${code} — ${args.percent}% (${args.active ? "مفعّل" : "متوقف"})`,
      );
      return { ok: true, id: existing._id };
    }

    const id = await ctx.db.insert("discountCodes", {
      code,
      percent: args.percent,
      active: args.active,
      maxUses: args.maxUses,
      uses: 0,
      expiresAt: args.expiresAt,
      note,
      createdAt: now,
      updatedAt: now,
    });
    await writeAudit(ctx, admin._id, "إنشاء كود خصم", `${code} — ${args.percent}%`);
    return { ok: true, id };
  },
});

// حذف كود خصم.
export const deleteDiscount = mutation({
  args: { id: v.id("discountCodes") },
  handler: async (ctx, args): Promise<{ ok: true } | Fail> => {
    const admin = await requireAdmin(ctx);
    const existing = await ctx.db.get("discountCodes", args.id);
    if (!existing) return { ok: false, error: "NOT_FOUND" };
    await ctx.db.delete(existing._id);
    await writeAudit(ctx, admin._id, "حذف كود خصم", existing.code);
    return { ok: true };
  },
});
