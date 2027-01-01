import { NextResponse, type NextRequest } from "next/server";

// معرفة دور المستخدم داخل صفحات Qureo الثابتة (public/qureo):
// المدير فقط تُفتح له أزرار النسخ والطباعة والتصوير، والطلاب والزوار يُقفل عليهم ذلك.
// يُرسل الحارس رمز جلسة Convex في ترويسة Authorization، ونحن نتحقق منه على الخادم.

const CONVEX_URL = process.env.NEXT_PUBLIC_CONVEX_URL ?? "";

export const dynamic = "force-dynamic";

const stranger = { signedIn: false, admin: false, blocked: false, name: null, phone: null };

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!CONVEX_URL || !token) {
    return NextResponse.json(stranger, { headers: { "Cache-Control": "no-store" } });
  }
  try {
    const res = await fetch(`${CONVEX_URL}/api/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ path: "users:me", args: {}, format: "json" }),
      cache: "no-store",
    });
    if (!res.ok) {
      return NextResponse.json(stranger, { headers: { "Cache-Control": "no-store" } });
    }
    const data = (await res.json()) as {
      status?: string;
      value?: { role?: string; blocked?: boolean; name?: string; phone?: string } | null;
    };
    const me = data.status === "success" ? data.value : null;
    if (!me) {
      return NextResponse.json(stranger, { headers: { "Cache-Control": "no-store" } });
    }
    return NextResponse.json(
      {
        signedIn: true,
        admin: me.role === "admin",
        blocked: me.blocked === true,
        name: me.name ?? null,
        phone: me.phone ?? null,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(stranger, { headers: { "Cache-Control": "no-store" } });
  }
}
