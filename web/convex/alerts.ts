import type { Id } from "./_generated/dataModel";
import { query } from "./_generated/server";
import { requireAdmin } from "./shared";

const DAY_MS = 24 * 60 * 60 * 1000;

// تنبيهات المدير: اشتراكات قاربت على الانتهاء خلال 5 أيام + طلبات اشتراك بانتظار المراجعة.
// الواجهة تبني منها روابط واتساب جاهزة (wa.me) لإرسال التذكير بضغطة واحدة دون أي خدمة خارجية.
export const adminAlerts = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const now = Date.now();
    const soon = now + 5 * DAY_MS;

    const users = await ctx.db.query("users").collect();
    const byId = new Map(users.map((u) => [u._id, u]));
    const studentOf = (id: Id<"users">) => {
      const u = byId.get(id);
      return { name: u?.name ?? null, phone: u?.phone ?? null };
    };

    const subs = await ctx.db.query("subscriptions").collect();
    const expiring = subs
      .filter((s) => s.expiresAt > now && s.expiresAt <= soon)
      .sort((a, b) => a.expiresAt - b.expiresAt)
      .map((s) => ({
        _id: s._id,
        title: s.title,
        expiresAt: s.expiresAt,
        student: studentOf(s.userId),
      }));

    const requests = await ctx.db
      .query("subscriptionRequests")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .collect();
    const pending = requests
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((r) => ({
        _id: r._id,
        title: r.title,
        price: r.price,
        discountCode: r.discountCode ?? "",
        createdAt: r.createdAt,
        student: studentOf(r.userId),
      }));

    return { expiring, pending };
  },
});
