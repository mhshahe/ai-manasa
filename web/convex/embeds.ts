import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { accessFor } from "./billing";
import { requireAdmin, SLUG_RE, writeAudit, type Fail } from "./shared";

// محتوى HTML إضافي (شرح/اختبار) يرفعه المدير ويُربط بدرس.
// الملفات تُخزَّن في Convex Storage، وتُعرض داخل iframe معزول في صفحة الدرس.
// الاختبار الإضافي للتدريب فقط — لا تُسجَّل نتيجته في تقدم الطالب.

const MAX_HTML_BYTES = 2 * 1024 * 1024;

const kindArg = v.union(v.literal("explanation"), v.literal("quiz"));

// استعلام عام: يعيد المحتوى الإضافي النشط لدرس، بعد فحص صلاحية الوصول.
// (يستدعيه /api/lesson/[code] برمز جلسة الطالب، فيتحقق الخادم من الصلاحية بنفسه.)
export const listForLesson = query({
  args: { lessonSlug: v.string() },
  handler: async (ctx, args) => {
    const out = {
      explanation: [] as { _id: Id<"lessonEmbeds">; title: string; url: string }[],
      quiz: [] as { _id: Id<"lessonEmbeds">; title: string; url: string }[],
    };
    if (!SLUG_RE.test(args.lessonSlug)) return out;
    const access = await accessFor(ctx, args.lessonSlug);
    const rows = await ctx.db
      .query("lessonEmbeds")
      .withIndex("by_lesson", (q) => q.eq("lessonSlug", args.lessonSlug))
      .collect();
    const active = rows.filter((r) => r.active).sort((a, b) => a.order - b.order);
    for (const r of active) {
      if (r.kind === "explanation" && !access.lesson) continue;
      if (r.kind === "quiz" && !access.quiz) continue;
      const url = await ctx.storage.getUrl(r.fileId);
      if (!url) continue;
      out[r.kind].push({ _id: r._id, title: r.title, url });
    }
    return out;
  },
});

// قائمة كل الملفات الإضافية للمدير (للوحة الأدمن).
export const adminList = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("lessonEmbeds").collect();
    const sorted = rows.sort(
      (a, b) =>
        a.lessonSlug.localeCompare(b.lessonSlug) ||
        a.kind.localeCompare(b.kind) ||
        a.order - b.order,
    );
    const out: {
      _id: Id<"lessonEmbeds">;
      lessonSlug: string;
      kind: "explanation" | "quiz";
      title: string;
      order: number;
      active: boolean;
      createdAt: number;
      url: string | null;
    }[] = [];
    for (const r of sorted) {
      out.push({
        _id: r._id,
        lessonSlug: r.lessonSlug,
        kind: r.kind,
        title: r.title,
        order: r.order,
        active: r.active,
        createdAt: r.createdAt,
        url: await ctx.storage.getUrl(r.fileId),
      });
    }
    return out;
  },
});

// رابط رفع مؤقت لـ Convex Storage (للمدير فقط).
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

// فحص الملف المرفوع: موجود، حجمه مقبول، ومحتواه HTML.
async function checkUploadedHtml(
  ctx: MutationCtx,
  fileId: Id<"_storage">,
): Promise<Fail | null> {
  const blob = await ctx.storage.get(fileId);
  if (!blob) return { ok: false, error: "FILE_NOT_FOUND" };
  if (blob.size > MAX_HTML_BYTES) {
    await ctx.storage.delete(fileId);
    return { ok: false, error: "FILE_TOO_LARGE" };
  }
  const head = (await blob.text()).slice(0, 4000).toLowerCase();
  const looksHtml =
    head.includes("<!doctype html") || head.includes("<html") || head.includes("<body");
  if (!looksHtml) {
    await ctx.storage.delete(fileId);
    return { ok: false, error: "INVALID_FILE" };
  }
  return null;
}

export const createEmbed = mutation({
  args: {
    lessonSlug: v.string(),
    kind: kindArg,
    title: v.string(),
    fileId: v.id("_storage"),
  },
  handler: async (
    ctx,
    args,
  ): Promise<{ ok: true; id: Id<"lessonEmbeds"> } | Fail> => {
    const admin = await requireAdmin(ctx);
    if (!SLUG_RE.test(args.lessonSlug)) return { ok: false, error: "INVALID_SLUG" };
    const title = args.title.trim();
    if (title.length < 2 || title.length > 80) return { ok: false, error: "INVALID_TITLE" };
    const bad = await checkUploadedHtml(ctx, args.fileId);
    if (bad) return bad;

    const existing = await ctx.db
      .query("lessonEmbeds")
      .withIndex("by_lesson", (q) => q.eq("lessonSlug", args.lessonSlug))
      .collect();
    const order =
      existing
        .filter((r) => r.kind === args.kind)
        .reduce((m, r) => Math.max(m, r.order), 0) + 1;
    const now = Date.now();
    const id = await ctx.db.insert("lessonEmbeds", {
      lessonSlug: args.lessonSlug,
      kind: args.kind,
      title,
      fileId: args.fileId,
      order,
      active: true,
      createdAt: now,
      updatedAt: now,
    });
    await writeAudit(ctx, admin._id, "إضافة محتوى HTML", `${args.lessonSlug} — ${title}`);
    return { ok: true, id };
  },
});

export const updateEmbed = mutation({
  args: { id: v.id("lessonEmbeds"), title: v.string(), active: v.boolean() },
  handler: async (ctx, args): Promise<{ ok: true } | Fail> => {
    const admin = await requireAdmin(ctx);
    const row = await ctx.db.get("lessonEmbeds", args.id);
    if (!row) return { ok: false, error: "NOT_FOUND" };
    const title = args.title.trim();
    if (title.length < 2 || title.length > 80) return { ok: false, error: "INVALID_TITLE" };
    await ctx.db.patch(row._id, { title, active: args.active, updatedAt: Date.now() });
    await writeAudit(ctx, admin._id, "تعديل محتوى HTML", `${row.lessonSlug} — ${title}`);
    return { ok: true };
  },
});

export const deleteEmbed = mutation({
  args: { id: v.id("lessonEmbeds") },
  handler: async (ctx, args): Promise<{ ok: true } | Fail> => {
    const admin = await requireAdmin(ctx);
    const row = await ctx.db.get("lessonEmbeds", args.id);
    if (!row) return { ok: false, error: "NOT_FOUND" };
    await ctx.db.delete(row._id);
    await ctx.storage.delete(row.fileId);
    await writeAudit(ctx, admin._id, "حذف محتوى HTML", `${row.lessonSlug} — ${row.title}`);
    return { ok: true };
  },
});
