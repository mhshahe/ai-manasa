import Link from "next/link";
import { UNITS } from "@/lib/content";

export default function UnitsPage() {
  const terms = [1, 2];
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-bold mb-6">الوحدات</h1>
      {terms.map((t) => (
        <section key={t} className="mb-8">
          <h2 className="text-lg font-semibold mb-3">
            {t === 1 ? "الترم الأول" : "الترم الثاني"}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {UNITS.filter((u) => u.term === t).map((u) => (
              <li key={u.unit} className="rounded border bg-white p-4">
                <Link href={`/units/${u.unit}`} className="font-medium hover:underline">
                  الوحدة {u.unit}: {u.titleAr}
                </Link>
                <div className="text-xs text-slate-500 mt-1">{u.lessons.length} دروس</div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}