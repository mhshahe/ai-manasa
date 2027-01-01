"use client";

import Link from "next/link";
import { useState } from "react";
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
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
        <Link href="/" className="flex min-w-0 items-center gap-2.5" onClick={() => setOpen(false)}>
          <img src={SITE.logo} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-xl" />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-extrabold text-navy sm:text-base">
              {SITE.name}
            </span>
            <span className="hidden truncate text-[11px] text-muted sm:block">
              {SITE.subject} — البكالوريا المصرية
            </span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <div className="hidden min-w-0 items-center gap-1 md:flex md:gap-2">
          <nav className="flex flex-wrap items-center gap-1 text-sm">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={
                  "rounded-lg px-2.5 py-1.5 font-semibold transition-colors sm:px-3 " +
                  (isActive(item.href)
                    ? "bg-cream text-navy"
                    : "text-muted hover:bg-cream hover:text-navy")
                }
              >
                {item.label}
              </Link>
            ))}
          </nav>
          {CONVEX_CONFIGURED ? <AuthControls /> : null}
        </div>

        {/* Mobile hamburger */}
        <button
          type="button"
          aria-label="فتح القائمة"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-navy transition-colors hover:bg-cream md:hidden"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            {open ? (
              <>
                <path d="M6 6l12 12" />
                <path d="M18 6L6 18" />
              </>
            ) : (
              <>
                <path d="M4 7h16" />
                <path d="M4 12h16" />
                <path d="M4 17h16" />
              </>
            )}
          </svg>
        </button>
      </div>

      {/* Mobile dropdown */}
      {open ? (
        <div className="border-t border-line bg-white md:hidden">
          <div className="mx-auto max-w-6xl space-y-1 px-4 py-3">
            <nav className="flex flex-col gap-1">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={
                    "rounded-lg px-3 py-2 text-sm font-semibold transition-colors " +
                    (isActive(item.href)
                      ? "bg-cream text-navy"
                      : "text-muted hover:bg-cream hover:text-navy")
                  }
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            {CONVEX_CONFIGURED ? (
              <div className="border-t border-line pt-2">
                <MobileAuthControls onNavigate={() => setOpen(false)} />
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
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

function MobileAuthControls({ onNavigate }: { onNavigate: () => void }) {
  const router = useRouter();
  const { signOut } = useAuthActions();
  const me = useQuery(api.users.me);
  return (
    <>
      <AuthLoading>
        <span className="px-3 py-2 text-slate-400">…</span>
      </AuthLoading>
      <Unauthenticated>
        <div className="flex flex-col gap-1">
          <Link
            href="/login"
            onClick={onNavigate}
            className="rounded-lg px-3 py-2 text-sm font-semibold text-navy hover:bg-cream"
          >
            دخول
          </Link>
          <Link
            href="/register"
            onClick={onNavigate}
            className="rounded-lg bg-navy px-3 py-2 text-sm font-bold text-white transition-colors hover:bg-navy-2"
          >
            إنشاء حساب
          </Link>
        </div>
      </Unauthenticated>
      <Authenticated>
        <div className="flex flex-col gap-1">
          <Link
            href="/student"
            onClick={onNavigate}
            className="rounded-lg px-3 py-2 text-sm font-semibold text-navy hover:bg-cream"
          >
            لوحة الطالب
          </Link>
          {me?.role === "admin" ? (
            <Link
              href="/admin"
              onClick={onNavigate}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-navy hover:bg-cream"
            >
              لوحة المدير
            </Link>
          ) : null}
          <button
            type="button"
            className="rounded-lg border border-line px-3 py-2 text-start text-sm font-semibold text-muted hover:bg-cream hover:text-navy"
            onClick={async () => {
              onNavigate();
              await signOut();
              router.replace("/");
              router.refresh();
            }}
          >
            خروج
          </button>
        </div>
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