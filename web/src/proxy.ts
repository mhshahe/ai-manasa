import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// حماية ملفات الشرح التفاعلي (الصور والصوت) الموجودة في public/learn:
// لا تُقدَّم أي صفحة أو تسجيل إلا بعد التحقق من الخادم (billing.checkLesson)
// أن الدرس مجاني، أو أن النظام المدفوع متوقف، أو أن حامل الرمز (t) طالب مشترك/مدير.
// الواجهة تضيف رمز الجلسة إلى روابط الصور والصوت بعد نجاح فحص الصلاحية.

const CONVEX_URL = process.env.NEXT_PUBLIC_CONVEX_URL ?? "";
const LEARN_PREFIX = "/learn/";
const ASSET_RE =
  /^\/learn\/interactive\/(\d-\d)\/(?:pages\/page-\d+\.svg|audio\/page-\d+-(?:ar|en)\.(?:m4a|mp3))$/;

async function lessonAllowed(lessonSlug: string, token: string | null): Promise<boolean> {
  if (!/^\d-\d$/.test(lessonSlug)) return false;
  // لم تُضبط قاعدة البيانات (تشغيل محلي بلا خادم): نسمح بالملفات فقط.
  if (!CONVEX_URL) return true;
  try {
    const res = await fetch(`${CONVEX_URL}/api/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        path: "billing:checkLesson",
        args: { lessonSlug },
        format: "json",
      }),
      cache: "no-store",
    });
    if (!res.ok) return false;
    const data = (await res.json()) as {
      status?: string;
      value?: { lesson?: boolean };
    };
    return data.status === "success" && data.value?.lesson === true;
  } catch {
    return false;
  }
}

export async function proxy(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;
  if (pathname.startsWith(LEARN_PREFIX)) {
    const m = ASSET_RE.exec(pathname);
    if (!m) {
      return new NextResponse("Not found", { status: 404 });
    }
    const ok = await lessonAllowed(m[1], searchParams.get("t"));
    if (!ok) {
      return new NextResponse("Forbidden", {
        status: 403,
        headers: { "Cache-Control": "no-store" },
      });
    }
    const res = NextResponse.next();
    res.headers.set("Cache-Control", "private, max-age=3600");
    return res;
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/learn/:path*"],
};
