import type { Metadata } from "next";
import { SearchClient } from "@/components/search-client";

export const metadata: Metadata = { title: "البحث الذكي في المنصة" };

export default function SearchPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <header className="mb-6">
        <span className="text-xs font-extrabold text-gold">بحث ذكي</span>
        <h1 className="mt-1 text-3xl font-extrabold text-navy">ابحث في المنصة</h1>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
          اكتب سؤالًا أو كلمات من المنهج، وستحصل على أفضل المقتطفات من نص الدروس المتاحة لك
          ومن فصول الشرح التفاعلي وقاموس المصطلحات — الإجابات من محتوى المنصة فقط.
        </p>
      </header>
      <SearchClient />
    </main>
  );
}
