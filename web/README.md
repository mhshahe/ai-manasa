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

### النشر على Vercel — الحالة الحالية

- المنشور (الإنتاج): `https://ai-manasa.vercel.app` — مشروع `ai-manasa` (Framework: Next.js، Root Directory: `web`).
- متغير البيئة `NEXT_PUBLIC_CONVEX_URL` مضبوط في إعدادات المشروع على Vercel (production / preview / development) وقيمته عنوان Convex الإنتاجي `https://beloved-goldfinch-928.eu-west-1.convex.cloud`.
- النشر من الجهاز عبر Vercel CLI: `vercel build --prod` من مجلد `web/` ثم `vercel deploy --prebuilt --prod` (المفتاح في سر المشروع باسم `VERECL_TOKEN`).
  - قيد معروف: من `web/` يضيف CLI مسار `rootDirectory` فيخطئ بـ `web/web`؛ الحل المؤقت ضبط `settings.rootDirectory=null` في `web/.vercel/project.json` قبل النشر ثم إعادته إلى `web` بعده (إعداد المشروع على Vercel يبقى `web`).
- المشروع مرتبط بمستودع GitHub `mhshahe/ai-manasa`، لكن الفرع `main` هناك لا يحتوي مجلد `web/` بعد؛ لذلك لا يوجد نشر تلقائي للدفعات الجديدة حتى يُرفع كود `web/` إلى المستودع.
- ملاحظة: لا تستخدم مجلد `docs/` ولا ملفات `freebuff-sites-build/` في Vercel؛ المنصة كلها في `web/`.

### محتوى المنصة (محلي بالكامل — بلا روابط لمصادر خارجية)

- الهوية والنصوص: `src/lib/site.ts` (الاسم، بيانات المهندس، جهات الاتصال، روابط وزارية فقط).
- الصورة الشخصية: `public/brand/portrait.webp` (البطل والصورة المصغرة) و`public/brand/portrait-2.webp` (قسم «عن صاحب المنصة») — استبدل الملفين ببورتريه رأسي جديد بنفس الاسمين.
- المولّد: `python3 scripts/build_platform.py` من جذر المشروع، يقرأ المصادر المحلية (`src/site/` و`data/`) ويكتب:
  - `src/generated/lessons/<code>.json`: شرح كل درس (HTML منظف بلا روابط)، الشرح التفاعلي (صفحات + نص عربي/إنجليزي + صوت)، أسئلة الدرس.
  - `src/generated/glossary.json`: 242 مصطلحًا + قسم الخلط بين المصطلحات.
  - `src/generated/lessons.ts`: فهرس الأنواع والدوال.
  - `public/learn/interactive/<code>/pages/*.svg` و`audio/*.m4a`: 673 صفحة و1,346 تسجيلًا (14 درسًا في الترم الأول)، تُنزَّل مرة واحدة وتُستخدم من الكاش في التشغيل التالي (`--skip-download` لتخطي التنزيل).
- المحتوى الناتج لا يحتوي أي إشارة إلى مواقع الشرح الأصلية ولا أي روابط خارجية؛ الروابط الخارجية الوحيدة المسموح بها هي المواقع الوزارية في `SITE.ministryLinks`.
- الصفحات الجديدة: `/glossary` (قاموس قابل للبحث)، تبويبات الدرس: شرح الدرس / الشرح التفاعلي المسموع / اختبر نفسك.
- بعد أي تعديل في المحتوى: أعد تشغيل المولّد ثم `npm run build` ثم النشر.

### النشر (Freebuff Sites) — الحالة الحالية

- المنشور: `https://site-c746hd.freebuff.site` (الإنتاج) — نسخة المعاينة: `https://site-c746hd-preview.freebuff.site`.
- الخادم (Convex): النشر الإنتاجي `beloved-goldfinch-928`، وعنوانه مُدمج في البناء من `NEXT_PUBLIC_CONVEX_URL` في `.env.local`.
- إعادة البناء بعد أي تعديل: `cd web && bash scripts/publish.sh` ثم نشر `web/freebuff-sites-build/manifest.json` (من زر Publish في Sites).
  - السكربت يثبّت `@opennextjs/cloudflare@1.21.2` و`wrangler@4.177.0` لأن الإصدار 1.20.12 (الذي يضعه زر Publish) لا يعمل مع Next 16.5، ثم يبني ويكتب الحزمة.
  - لا تُستخدم `cacheComponents` / `partialPrefetching` في `next.config.ts` لأنها تسبب توقف Worker على Cloudflare.
- في التطوير على نطاق معاينة: `DEV_ORIGINS=<preview-hostname> npm run dev`.
- لإعادة رفع تعديل على دوال Convex إلى الإنتاج: `cd web && CONVEX_DEPLOY_KEY="$CONVEX_DEPLOY_KEY_PROD" npx convex deploy --yes` (المفتاح الإنتاجي محفوظ في أسرار المشروع باسم `CONVEX_DEPLOY_KEY_PROD`).
- الـ deployment التجريبي `expert-warbler-941` لم يعد مستخدمًا في الموقع المنشور.

## النظام المالي (الاشتراكات والصلاحيات)

- الخادم: `convex/billing.ts` والجداول `plans` + `subscriptions` + `settings` في `convex/schema.ts`.
- الصلاحية تُحسب على الخادم دائمًا: `billing.checkLesson({ lessonSlug })` للزائر/الطالب، و`billing.myAccess` للوحة الطالب، و`billing.getPricing` لصفحة الأسعار. المدير يرى كل المحتوى دائمًا.
- لكل درس صلاحيتان منفصلتان: `lessonSlugs` (الشرح + الشرح التفاعلي المسموع) و`quizSlugs` (اختبار «اختبر نفسك»).
- الافتراضي: كل المحتوى مفتوح (مفتاح «تشغيل النظام المدفوع» في الإعدادات متوقف). المجاني الافتراضي: درس `1-1` واختباره. بعد إنشاء الباقات، شغّل المفتاح من لوحة المدير ← الإعدادات.
- لوحة المدير `/admin`: تبويبات الاشتراكات والمالية (إحصائيات + منح اشتراك/تجديد + تمديد + إنهاء + حذف)، الباقات والأسعار (اسم + سعر + مدة بالأيام + دروس + اختبارات)، الطلاب، الإعدادات.
- صفحة `/pricing` للطلاب: الباقات المنشورة + المجاني للجميع + خطوات الاشتراك وأرقام التواصل.
- صفحة الدرس `/lessons/[code]`: مكوّن `src/components/lesson-access.tsx` يخفي المحتوى المدفوع ويعرض بطاقة «المحتوى المدفوع» برابط لصفحة الأسعار.
- **حماية ملفات الشرح التفاعلي:** `src/proxy.ts` يعترض كل طلب إلى `/learn/*` ويتأكد من الخادم (`billing:checkLesson`) أن الدرس مجاني، أو النظام المدفوع متوقف، أو رمز الجلسة `?t=` لطالب مشترك/مدير؛ غير ذلك 403. مكوّن `LessonViewer` يضيف رمز الجلسة (`useAuthToken`) إلى روابط الصور والصوت. ملفات `src/generated` (نصوص الشرح والأسئلة) تبقى ثابتة وتُحمَّل كبيانات صفحة؛ الحماية الكاملة لها تحتاج نقلها لخادم/تخزين Convex (مرحلة تالية إن لزم).

### مزايا إضافية (النسخة الاحترافية)
- **نتائج الاختبارات:** جدول `quizAttempts` + `learning.saveAttempt/myAttempts`؛ «اختبر نفسك» يحفظ النتيجة تلقائيًا عند اكتمال الأسئلة الموضوعية ويعرض أفضل نتيجة وعدد المحاولات، ولوحة الطالب تعرض آخر النتائج.
- **استكمال الشرح التفاعلي:** `progress.setLastPage/getLastPage` يحفظ آخر صفحة لكل درس للطالب المسجَّل ويعيده إليها.
- **الاختبار الشامل `/exams`:** أسئلة عشوائية (حتى 20 اختيار + 10 صح/خطأ) من الدروس المتاحة للطالب، مؤقّت 15 دقيقة، تسليم تلقائي، مراجعة بالشرح، وحفظ النتيجة (`lessonSlug: "exam"`).
- **طلبات الاشتراك:** `/pricing` ← «اطلب الاشتراك» (طريقة الدفع + ملاحظة + صورة إثبات الدفع عبر مخزن Convex) ← جدول `subscriptionRequests` ← تبويب «طلبات الاشتراك» في `/admin` (موافقة وتفعيل فوري بلقطة الباقة أو رفض بسبب).
- **نسيت كلمة السر:** `/forgot-password` يسجّل طلبًا في `passwordResetRequests` فقط عند تطابق اسم المستخدم مع رقم التليفون؛ المدير يعيد التعيين من تبويب «الطلاب» (`requests.adminResetPassword` عبر دالة كلمة السر الداخلية في Convex Auth). الطالب المسجَّل يغيّر كلمة السر من لوحة الطالب (`api.auth.changePassword`).
- **أدوات المدير:** إيقاف/إلغاء إيقاف حساب (`admin.setBlocked`؛ الحساب الموقوف يُمنع في `checkLesson/myAccess/saveAttempt`)، بحث وتصفية في الطلاب والاشتراكات، تصدير CSV، سجل عمليات `auditLog` (تبويب «سجل العمليات»)، إحصائيات في أعلى اللوحة.
- **تنبيهات الانتهاء:** تنبيه للطالب في لوحة الطالب عند بقاء 7 أيام أو أقل، وعدّاد «تنتهي خلال 7 أيام» في لوحة المدير.
- **بحث موحّد `/search`:** في عناوين الدروس وشروحها وقاموس المصطلحات.
- **PWA:** `src/app/manifest.ts` + `public/sw.js` + `/offline` + أيقونات `public/brand/icon-192.png` و`icon-512.png`؛ تثبيت على الشاشة الرئيسية وصفحة «لا يوجد اتصال» (لا يخزّن الدروس المدفوعة).
- **SEO وصفحات:** `sitemap.ts` و`robots.ts` وmetadataBase/OpenGraph، صفحة 404 مخصّصة، `/faq`، `/about`، وروابط جديدة في الهيدر والفوتر.
- «المراجعات» ليست قسمًا مستقلًا؛ الاختبار الشامل يجمع أسئلة الدروس المتاحة، ويمكن إبقاء أي درس/اختبار مجانيًا للتدريب.

## Structure
- `src/app/` — pages: home, units, lessons (شرح + شرح تفاعلي مسموع + أسئلة), glossary, pricing, login, register, student, admin.
- `src/lib/content.ts` — units → lessons (عناوين فقط بلا روابط).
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
