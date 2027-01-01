import type { Metadata } from "next";
import { UNITS } from "@/lib/content";
import { LESSON_CONTENT } from "@/generated/lessons";
import glossary from "@/generated/glossary.json";
import { SearchClient, type SearchItem } from "@/components/search-client";

export const metadata: Metadata = { title: "البحث في المنصة" };

export default function SearchPage() {
  const items: SearchItem[] = [];

  // الفهرس يعرض العناوين وأسماء صفحات الشرح فقط — نص الدرس المحمي لا يُرسل لصفحة البحث.
  for (const u of UNITS) {
    for (const l of u.lessons) {
      const c = LESSON_CONTENT[l.code];
      const pageTitles = c?.interactive?.pages.map((p) => p.title).join(" ") ?? "";
      items.push({
        kind: "lesson",
        title: `${l.code} — ${l.titleAr}`,
        sub: `الوحدة ${u.unit}: ${u.titleAr} · ${u.termLabel}`,
        href: `/lessons/${l.code}`,
        text: `${l.titleAr} ${pageTitles} ${u.titleAr}`,
      });
    }
  }

  for (const t of glossary.terms) {
    items.push({
      kind: "term",
      title: t.ar,
      sub: `مصطلح · الدرس ${t.lesson} · ${t.en}`,
      href: "/glossary",
      text: `${t.ar} ${t.en} ${t.search}`,
    });
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <header className="mb-6">
        <span className="text-xs font-extrabold text-gold">بحث موحّد</span>
        <h1 className="mt-1 text-3xl font-extrabold text-navy">ابحث في المنصة</h1>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
          ابحث في عناوين الدروس وفصول الشرح وفي قاموس المصطلحات — اكتب كلمة أو جزءًا من كلمة.
        </p>
      </header>
      <SearchClient items={items} />
    </main>
  );
}
