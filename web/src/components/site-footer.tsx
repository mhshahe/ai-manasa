"use client";

import Link from "next/link";
import { useState } from "react";
import { SITE } from "@/lib/site";

export function SiteFooter() {
  const t = SITE.teacher;
  const [open, setOpen] = useState(false);

  return (
    <footer className="mt-16 bg-navy text-slate-300">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-3">
            <img src={SITE.logo} alt="" width={48} height={48} className="h-12 w-12 rounded-xl" />
            <div className="leading-tight">
              <div className="text-base font-extrabold text-white">{SITE.name}</div>
              <div className="text-xs text-gold-2">{SITE.subject} — {SITE.grade}</div>
            </div>
          </div>
          <p className="mt-4 text-sm leading-7 text-slate-300">{SITE.tagline}</p>
          <p className="mt-4 text-sm leading-7">
            <span className="block font-bold text-white">{t.name}</span>
            <span className="block text-slate-300">{t.role}</span>
            <span className="block text-slate-400">{t.org}</span>
          </p>
        </div>

        <div>
          <h4 className="mb-3 text-sm font-extrabold text-gold-2">روابط سريعة</h4>
          <ul className="space-y-2 text-sm">
            <li><Link href="/" className="hover:text-white">الرئيسية</Link></li>
            <li><Link href="/units" className="hover:text-white">الوحدات الدراسية</Link></li>
            <li><Link href="/lessons/1-1" className="hover:text-white">ابدأ من الدرس الأول</Link></li>
            <li><Link href="/exams" className="hover:text-white">الاختبار الشامل</Link></li>
            <li><Link href="/glossary" className="hover:text-white">قاموس المصطلحات</Link></li>
            <li><Link href="/search" className="hover:text-white">البحث في المنصة</Link></li>
            <li><Link href="/pricing" className="hover:text-white">الاشتراكات والأسعار</Link></li>
            <li><Link href="/faq" className="hover:text-white">الأسئلة الشائعة</Link></li>
            <li><Link href="/about" className="hover:text-white">عن المنصة</Link></li>
            <li><Link href="/login" className="hover:text-white">تسجيل الدخول</Link></li>
            <li><Link href="/register" className="hover:text-white">إنشاء حساب طالب</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-sm font-extrabold text-gold-2">تواصل مع المهندس</h4>
          <ul className="space-y-2 text-sm">
            {t.phones.map((p) => (
              <li key={p}>
                <a href={`tel:${p}`} dir="ltr" className="inline-block hover:text-white">
                  {p}
                </a>
              </li>
            ))}
            <li>
              <a href={`mailto:${t.email}`} dir="ltr" className="inline-block hover:text-white">
                {t.email}
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-sm font-extrabold text-gold-2">مواقع وزارية</h4>
          <ul className="space-y-2 text-xs leading-6">
            {SITE.ministryLinks.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white"
                >
                  {l.label} ↗
                </a>
              </li>
            ))}
          </ul>

          <h4 className="mb-3 mt-6 text-sm font-extrabold text-gold-2">السيرة والبرتفوليو</h4>
          <div className="flex flex-col gap-2 text-sm">
            <a
              href={t.cvUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 hover:bg-white/10 hover:text-white"
            >
              <span>📄</span>
              <span>السيرة الذاتية</span>
            </a>
            <a
              href={t.portfolioUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 hover:bg-white/10 hover:text-white"
            >
              <span>💼</span>
              <span>البرتفوليو</span>
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto mb-20 flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-400 sm:mb-20 sm:flex-row">
          <span>
            © 2026 {SITE.name} — {SITE.subject} — {SITE.grade}
          </span>
          <span>إعداد وتقديم: {t.name}</span>
        </div>
      </div>

      {/* Pulsing side icon with CV/portfolio */}
      <div className="fixed bottom-5 left-5 z-40 sm:bottom-6 sm:left-6">
        <button
          type="button"
          aria-label="السيرة الذاتية والبرتفوليو"
          onClick={() => setOpen((v) => !v)}
          className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gold text-navy shadow-lg transition-transform hover:scale-105"
        >
          <span className="pointer-events-none absolute inset-0 rounded-full bg-gold animate-ping opacity-40" />
          <span className="relative text-xl">👤</span>
        </button>

        {open ? (
          <div className="absolute bottom-16 left-0 w-56 max-w-[calc(100vw-2.5rem)] rounded-2xl border border-white/10 bg-navy p-3 shadow-2xl">
            <p className="mb-2 text-xs font-bold text-gold-2">السيرة والبرتفوليو</p>
            <div className="flex flex-col gap-2">
              <a
                href={t.cvUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-white/5 px-3 py-2 text-sm hover:bg-white/10"
              >
                📄 السيرة الذاتية
              </a>
              <a
                href={t.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-white/5 px-3 py-2 text-sm hover:bg-white/10"
              >
                💼 البرتفوليو
              </a>
            </div>
          </div>
        ) : null}
      </div>
    </footer>
  );
}