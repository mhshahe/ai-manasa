import { ReactNode } from "react";
import { SITE } from "@/lib/site";

const PERKS = [
  "شرح كامل لـ23 درسًا موزعة على 7 وحدات",
  "شرح تفاعلي مسموع: 673 صفحة مصوّرة و1,346 تسجيلًا صوتيًا",
  "بنك أسئلة وتدريبات بتصحيح فوري",
  "قاموس مصطلحات (242 مصطلحًا) بالعربية والإنجليزية",
  "حساب طالب لحفظ تقدّمك في الدروس",
];

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const t = SITE.teacher;
  return (
    <div className="relative overflow-hidden hero-bg">
      <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 lg:grid-cols-[1.05fr_.95fr] lg:py-16">
        <section className="text-white">
          <div className="flex items-center gap-3">
            <img src={SITE.logo} alt="" width={52} height={52} className="h-13 w-13 rounded-2xl" />
            <div className="leading-tight">
              <div className="text-lg font-extrabold">{SITE.name}</div>
              <div className="text-xs text-gold-2">{SITE.subject}</div>
            </div>
          </div>

          <h1 className="mt-6 text-3xl font-extrabold leading-snug sm:text-4xl">
            منهجك في <span className="text-gold-2">{SITE.subject}</span>
            <br />
            بين يديك في مكان واحد
          </h1>
          <p className="mt-3 text-sm text-slate-200 sm:text-base">{SITE.tagline}</p>

          <ul className="mt-6 space-y-2.5 text-sm">
            {PERKS.map((p) => (
              <li key={p} className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold/20 text-gold-2">
                  <svg
                    viewBox="0 0 24 24"
                    width="13"
                    height="13"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m5 12.5 4.5 4.5L19 7.5" />
                  </svg>
                </span>
                <span className="text-slate-100">{p}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={SITE.photo}
              alt={t.name}
              width={56}
              height={56}
              className="h-14 w-14 rounded-xl object-cover object-top ring-2 ring-gold/60"
            />
            <div className="leading-tight">
              <div className="text-sm font-extrabold">{t.name}</div>
              <div className="text-xs text-slate-300">{t.role}</div>
              <div className="text-[11px] text-slate-400">{t.org}</div>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-white/40 bg-white/95 p-6 shadow-2xl backdrop-blur sm:p-8">
          <h2 className="text-2xl font-extrabold text-navy">{title}</h2>
          <p className="mb-6 mt-1 text-sm leading-7 text-muted">{subtitle}</p>
          {children}
        </section>
      </div>
    </div>
  );
}
