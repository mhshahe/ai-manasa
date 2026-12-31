import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-20 text-center">
      <div className="card p-8 sm:p-10">
        <div className="text-6xl font-extrabold text-gold">404</div>
        <h1 className="mt-3 text-2xl font-extrabold text-navy">الصفحة غير موجودة</h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-muted">
          الرابط الذي فتحته غير صحيح أو أن الصفحة نُقلت. يمكنك العودة إلى الرئيسية أو اختيار
          وحدة من الوحدات الدراسية.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/" className="btn-navy text-sm">
            الرئيسية
          </Link>
          <Link href="/units" className="btn-gold text-sm">
            الوحدات الدراسية
          </Link>
          <Link
            href="/search"
            className="inline-flex items-center justify-center rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-bold text-navy hover:bg-cream"
          >
            البحث في المنصة
          </Link>
        </div>
      </div>
    </main>
  );
}
