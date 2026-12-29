# Web Platform (Next.js + Convex)

Next.js (App Router, TypeScript, Tailwind) + Convex (DB + Auth).

## Run locally
```bash
cd web
npm install
npm run dev
```

الدروس تعمل بدون خادم. صفحات الدخول (`/login`, `/register`, `/student`, `/admin`)
تحتاج `NEXT_PUBLIC_CONVEX_URL` وإلا تظهر رسالة «تسجيل الدخول غير مفعَّل بعد».

## الدخول (Auth) — طريقتان بكلمة السر

| الطريقة | كيف تعمل |
| --- | --- |
| اسم المستخدم + كلمة السر | مكوّن `usernamePassword` في Convex Auth (تشفير Argon2id). |
| رقم التليفون + كلمة السر | الطالب يكتب رقمه في نفس خانة الدخول؛ `users.usernameForLogin` يحوّل الرقم إلى اسم المستخدم ثم تتم المصادقة بكلمة السر. |

- التسجيل في `/register`: الاسم + اسم المستخدم + رقم التليفون + البريد (اختياري) + كلمة السر (10 أحرف على الأقل).
- الحساب واحد: يدخل الطالب باسم المستخدم أو برقم التليفون، وكلاهما بنفس كلمة السر.
- الأدوار: كل حساب جديد `student`. لتعيين مدير: لوحة Convex ← Data ← `users` ← عدّل `role` إلى `admin`.
- حماية الصفحات: `/student` و`/admin` تتحقق من الجلسة في الواجهة، والاستعلامات `users.me` و`users.listStudents` تتحقق من المستخدم على الخادم.

### التفعيل — الحالة الحالية

- الـ deployment (إنتاجي): `beloved-goldfinch-928` — الرابط `https://beloved-goldfinch-928.eu-west-1.convex.cloud`.
- `NEXT_PUBLIC_CONVEX_URL` مضبوط في `web/.env.local`.
- `convex/_generated/` مولَّد فعليًا عبر `npx convex deploy --yes`.
- الدخول باسم المستخدم أو رقم التليفون يعمل (تم اختباره: إنشاء حساب، دخول بالاسم، دخول بالرقم، كلمة سر خاطئة).
- لا يحتاج الخادم أي متغيرات بيئة إضافية (لا يوجد دخول بحساب جوجل).

### النشر على Vercel

المشروع جاهز لـ Vercel (اختبرنا `npm run build` وينجح):

1. ارفع المستودع إلى GitHub (الفرع الرئيسي) مع مجلد `web/`.
2. في Vercel: **Add New ← Project** ثم اختر المستودع.
3. **Root Directory:** `web` — و**Framework Preset:** Next.js (يكتشفه Vercel تلقائيًا).
4. **Environment Variables:** أضف `NEXT_PUBLIC_CONVEX_URL` = عنوان خادم Convex الإنتاجي (`https://beloved-goldfinch-928.eu-west-1.convex.cloud`).
5. اضغط **Deploy**. لا تحتاج أي إعداد آخر (ولا تستخدم `vercel.json`).

بديل بدون GitHub: `npx vercel deploy --prod` من مجلد `web` بعد `npx vercel login`، مع إضافة المتغير نفسه.

ملاحظة: لا تستخدم مجلد `docs/` ولا ملفات `freebuff-sites-build/` في Vercel؛ المنصة كلها في `web/`.

### النشر (Freebuff Sites) — الحالة الحالية

- المنشور: `https://site-c746hd.freebuff.site` (الإنتاج) — نسخة المعاينة: `https://site-c746hd-preview.freebuff.site`.
- الخادم (Convex): النشر الإنتاجي `beloved-goldfinch-928`، وعنوانه مُدمج في البناء من `NEXT_PUBLIC_CONVEX_URL` في `.env.local`.
- إعادة البناء بعد أي تعديل: `cd web && bash scripts/publish.sh` ثم نشر `web/freebuff-sites-build/manifest.json` (من زر Publish في Sites).
  - السكربت يثبّت `@opennextjs/cloudflare@1.21.2` و`wrangler@4.177.0` لأن الإصدار 1.20.12 (الذي يضعه زر Publish) لا يعمل مع Next 16.5، ثم يبني ويكتب الحزمة.
  - لا تُستخدم `cacheComponents` / `partialPrefetching` في `next.config.ts` لأنها تسبب توقف Worker على Cloudflare.
- في التطوير على نطاق معاينة: `DEV_ORIGINS=<preview-hostname> npm run dev`.
- لإعادة رفع تعديل على دوال Convex إلى الإنتاج: `cd web && CONVEX_DEPLOY_KEY="$CONVEX_DEPLOY_KEY_PROD" npx convex deploy --yes` (المفتاح الإنتاجي محفوظ في أسرار المشروع باسم `CONVEX_DEPLOY_KEY_PROD`).
- الـ deployment التجريبي `expert-warbler-941` لم يعد مستخدمًا في الموقع المنشور.

## Structure
- `src/app/` — pages: home, units, lessons (with parmaga embed), login, register, student, admin.
- `src/lib/content.ts` — levels → units → lessons (from data/unit*.json).
- `src/lib/auth-validation.ts` — تطبيع الهاتف واسم المستخدم (نفس قواعد الخادم).
- `convex/` — schema + auth (auth.ts), users, progress (يُفحص TypeScript أثناء رفع Convex).
- `src/components/convex-provider.tsx` — `ConvexAuthProvider` (no-op حتى يُضبط `NEXT_PUBLIC_CONVEX_URL`).

## AgentMail adapter (server-side)
`src/lib/agentmail.ts` wraps the `agentmail` SDK behind an injectable client:
- `getAgentMailAdapter()` — live factory. Reads `AGENTMAIL_API_KEY` on first use only; import is side-effect free.
- `ensureInbox()` — creates the inbox once and reuses its ID.
- `sendMessage()` / `replyToMessage()` — send through `inboxes.messages.send` / `.reply`; both require `approved: true`.
- `connectInbound()` — authenticates over the SDK WebSocket, subscribes to `message.received` for this inbox, ignores wrong-inbox, duplicate and self-mail events, and only stores pending drafts (no automatic replies).
- `listPendingReplies()` — drafts waiting for human review.
- `handleInboundEvent()` — same checks for a single event, usable from a webhook route.

Offline test (fake SDK, no key, no network):
```bash
cd web
npm test
```
Set `AGENTMAIL_API_KEY` in `web/.env.local` to use the live factory.
