import Link from "next/link";
import { SITE } from "@/lib/site";

export function SiteFooter() {
  const t = SITE.teacher;
  return (
    <footer className="mt-16 bg-navy text-slate-300">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <div className="flex items-center gap-3">
            <img src={SITE.logo} alt="" width={48} height={48} className="h-12 w-12 rounded-xl" />
            <div className="leading-tight">
              <div className="text-base font-extrabold text-white">{SITE.name}</div>
              <div className="text-xs text-gold-2">{SITE.subject} — {SITE.grade}</div>
            </div>
          </div>
          <p className="mt-4 max-w-md text-sm leading-7 text-slate-300">{SITE.tagline}</p>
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

          <h4 className="mb-3 mt-6 text-sm font-extrabold text-gold-2">مواقع وزارية</h4>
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
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-400 sm:flex-row">
          <span>
            © 2026 {SITE.name} — {SITE.subject} — {SITE.grade}
          </span>
          <span>إعداد وتقديم: {t.name}</span>
        </div>
      </div>
    </footer>
  );
}
