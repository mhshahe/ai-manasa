"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AuthLoading,
  Authenticated,
  Unauthenticated,
  useQuery,
} from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { api } from "../../convex/_generated/api";
import { CONVEX_CONFIGURED } from "@/lib/convex-ready";

export function SiteHeader() {
  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="text-sm font-bold sm:text-base">
          منصة البرمجة والذكاء الاصطناعي
        </Link>
        <nav className="flex items-center gap-2 text-sm sm:gap-3">
          <Link href="/units" className="hover:underline">
            الوحدات
          </Link>
          {CONVEX_CONFIGURED ? <AuthControls /> : null}
        </nav>
      </div>
    </header>
  );
}

function AuthControls() {
  return (
    <>
      <AuthLoading>
        <span className="text-slate-400">…</span>
      </AuthLoading>
      <Unauthenticated>
        <Link href="/login" className="hover:underline">
          دخول
        </Link>
        <Link
          href="/register"
          className="rounded bg-blue-600 px-3 py-1.5 text-white"
        >
          إنشاء حساب
        </Link>
      </Unauthenticated>
      <Authenticated>
        <SignedInLinks />
      </Authenticated>
    </>
  );
}

function SignedInLinks() {
  const router = useRouter();
  const { signOut } = useAuthActions();
  const me = useQuery(api.users.me);
  return (
    <>
      <Link href="/student" className="hover:underline">
        لوحة الطالب
      </Link>
      {me?.role === "admin" ? (
        <Link href="/admin" className="hover:underline">
          لوحة المدير
        </Link>
      ) : null}
      <button
        type="button"
        className="rounded border px-3 py-1.5"
        onClick={async () => {
          await signOut();
          router.replace("/");
          router.refresh();
        }}
      >
        خروج
      </button>
    </>
  );
}
