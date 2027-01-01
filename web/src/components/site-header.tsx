"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AuthLoading,
  Authenticated,
  Unauthenticated,
  useQuery,
} from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { api } from "../../convex/_generated/api";
import { CONVEX_CONFIGURED } from "@/lib/convex-ready";
import { SITE } from "@/lib/site";

const NAV = [
  { href: "/", label: "الرئيسية" },
  { href: "/units", label: "الوحدات" },
  { href: "/experience", label: "الخبرة العملية" },
  { href: "/exams", label: "الاختبار الشامل" },
  { href: "/glossary", label: "المصطلحات" },
  { href: "/flashcards", label: "المراجعة" },
  { href: "/search", label: "بحث" },
  { href: "/pricing", label: "الاشتراكات" },
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5">
        <Link href="/" className="flex items-center gap-2.5">
          <img src={SITE.logo} alt="" width={40} height={40} className="h-10 w-10 rounded-xl" />
          <span className="leading-tight">
            <span className="block text-sm font-extrabold text-navy sm:text-base">
              {SITE.name}
            </span>
            <span className="block text-[11px] text-muted">
              {SITE.subject} — البكالوريا المصرية
            </span>
          </span>
        </Link>

        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1 sm:gap-2">
          <nav className="flex max-w-full flex-wrap items-center gap-1 text-sm">
            {NAV.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    "rounded-lg px-2.5 py-1.5 font-semibold transition-colors sm:px-3 " +
                    (active
                      ? "bg-cream text-navy"
                      : "text-muted hover:bg-cream hover:text-navy")
                  }
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          {CONVEX_CONFIGURED ? <AuthControls /> : null}
        </div>
      </div>
    </header>
  );
}

function AuthControls() {
  return (
    <>
      <AuthLoading>
        <span className="px-2 text-slate-400">…</span>
      </AuthLoading>
      <Unauthenticated>
        <div className="flex items-center gap-1.5 border-s border-line ps-2 sm:gap-2 sm:ps-3">
          <Link
            href="/login"
            className="rounded-lg px-2.5 py-1.5 text-sm font-semibold text-navy hover:bg-cream sm:px-3"
          >
            دخول
          </Link>
          <Link
            href="/register"
            className="rounded-lg bg-navy px-3 py-1.5 text-sm font-bold text-white transition-colors hover:bg-navy-2 sm:px-4"
          >
            إنشاء حساب
          </Link>
        </div>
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
    <div className="flex items-center gap-1.5 border-s border-line ps-2 text-sm sm:gap-2 sm:ps-3">
      <Link
        href="/student"
        className="rounded-lg px-2.5 py-1.5 font-semibold text-navy hover:bg-cream sm:px-3"
      >
        لوحة الطالب
      </Link>
      {me?.role === "admin" ? (
        <Link
          href="/admin"
          className="rounded-lg px-2.5 py-1.5 font-semibold text-navy hover:bg-cream sm:px-3"
        >
          لوحة المدير
        </Link>
      ) : null}
      <button
        type="button"
        className="rounded-lg border border-line px-3 py-1.5 font-semibold text-muted hover:bg-cream hover:text-navy"
        onClick={async () => {
          await signOut();
          router.replace("/");
          router.refresh();
        }}
      >
        خروج
      </button>
    </div>
  );
}
