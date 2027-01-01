import type { Metadata } from "next";
import Link from "next/link";
import glossary from "@/generated/glossary.json";
import { FlashcardsClient } from "@/components/flashcards-client";

export const metadata: Metadata = { title: "بطاقات المراجعة" };

export default function FlashcardsPage() {
  const terms = glossary.terms.map((t) => ({
    unit: t.unit,
    lesson: t.lesson,
    ar: t.ar,
    en: t.en,
    mean: t.mean,
  }));
  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <header className="mb-6">
        <span className="text-xs font-extrabold text-gold">مراجعة سريعة</span>
        <h1 className="mt-1 text-3xl font-extrabold text-navy">بطاقات المراجعة</h1>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
          {glossary.total} بطاقة من قاموس المصطلحات: اقرأ المصطلح بالعربية، حاول تذكّر معناه
          بالإنجليزية، ثم اقلب البطاقة للتحقق. علّم ما تعرفه وتابع تقدّمك.
        </p>
        <p className="mt-2 text-xs text-muted">
          تفضّل القراءة الكاملة؟{" "}
          <Link href="/glossary" className="font-bold text-navy-3 hover:underline">
            افتح قاموس المصطلحات
          </Link>
        </p>
      </header>
      <FlashcardsClient terms={terms} />
    </main>
  );
}
