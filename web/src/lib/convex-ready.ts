// هل تم ضبط رابط Convex؟ (NEXT_PUBLIC_CONVEX_URL)
// الدروس لا تستعمل الخادم، لكن صفحات الدخول تحتاج الاتصال بقاعدة البيانات.
export const CONVEX_CONFIGURED = Boolean(process.env.NEXT_PUBLIC_CONVEX_URL);
