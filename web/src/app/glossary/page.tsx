import type { Metadata } from "next";
import { GlossaryClient } from "@/components/glossary-client";
import glossary from "@/generated/glossary.json";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "قاموس المصطلحات" };

export default function GlossaryPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <header className="mb-6">
        <span className="text-xs font-extrabold text-gold">قاموس المصطلحات</span>
        <h1 className="mt-1 text-3xl font-extrabold text-navy">
          مصطلحات {SITE.subject}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
          {glossary.total} مصطلحًا بالعربية والإنجليزية مع شرح مبسّط، يغطي الوحدات السبع ودروس
          المنهج كاملة. ابحث عن أي مصطلح أو صفِّ النتائج حسب الوحدة.
        </p>
      </header>
      <GlossaryClient terms={glossary.terms} extraHtml={glossary.extraHtml} />
    </main>
  );
}
