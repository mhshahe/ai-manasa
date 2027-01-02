"use client";

// إطار آمن لعرض محتوى HTML مرفوع من المدير (شرح/اختبار إضافي).
// sandbox يمنع الملف من الوصول لبيانات المنصة أو الجلسة.
export function EmbedFrame({ title, url }: { title: string; url: string }) {
  return (
    <div className="card overflow-hidden p-0">
      <div className="flex items-center justify-between gap-2 border-b border-line bg-[#fdfcf9] px-4 py-2.5">
        <h3 className="min-w-0 truncate text-sm font-extrabold text-navy">{title}</h3>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 text-xs font-bold text-navy-3 hover:underline"
        >
          فتح في تبويب جديد
        </a>
      </div>
      <iframe
        src={url}
        title={title}
        sandbox="allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="no-referrer"
        loading="lazy"
        className="h-[70vh] min-h-[480px] w-full bg-white"
      />
    </div>
  );
}
