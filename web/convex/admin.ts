import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { requireAdmin, writeAudit, type Fail } from "./shared";

// إيقاف/إلغاء إيقاف حساب طالب. الحساب الموقوف لا يصل إلى أي درس أو اختبار
// (الفحص في billing.checkLesson و billing.myAccess و learning.saveAttempt).
export const setBlocked = mutation({
  args: { userId: v.id("users"), blocked: v.boolean() },
  handler: async (ctx, args): Promise<{ ok: true } | Fail> => {
    const admin = await requireAdmin(ctx);
    const target = await ctx.db.get("users", args.userId);
    if (!target) return { ok: false, error: "STUDENT_NOT_FOUND" };
    if (target._id === admin._id) return { ok: false, error: "CANNOT_BLOCK_SELF" };
    if (target.role === "admin") return { ok: false, error: "CANNOT_BLOCK_ADMIN" };
    await ctx.db.patch(target._id, { blocked: args.blocked });
    await writeAudit(
      ctx,
      admin._id,
      args.blocked ? "إيقاف حساب" : "إلغاء إيقاف حساب",
      target.name ?? target.username ?? target.phone ?? "طالب",
    );
    return { ok: true };
  },
});
