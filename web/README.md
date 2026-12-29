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

- الـ deployment (تجريبي): `expert-warbler-941` — الرابط `https://expert-warbler-941.eu-west-1.convex.cloud`.
- `NEXT_PUBLIC_CONVEX_URL` مضبوط في `web/.env.local`.
- `convex/_generated/` مولَّد فعليًا عبر `npx convex deploy --yes`.
- الدخول باسم المستخدم أو رقم التليفون يعمل (تم اختباره: إنشاء حساب، دخول بالاسم، دخول بالرقم، كلمة سر خاطئة).
- لا يحتاج الخادم أي متغيرات بيئة إضافية (لا يوجد دخول بحساب جوجل).

### عند النشر على استضافة حقيقية

- اضبط `NEXT_PUBLIC_CONVEX_URL=https://expert-warbler-941.eu-west-1.convex.cloud` في إعدادات الاستضافة.
- للتجربة على نطاق معاينة في التطوير: `DEV_ORIGINS=<preview-hostname> npm run dev`.
- لإعادة رفع أي تعديل على دوال Convex: `cd web && npx convex deploy --yes`.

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
