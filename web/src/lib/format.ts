// تنسيق المبالغ والتواريخ المشترك بين صفحات الاشتراكات ولوحة المدير.

// الوقت الحالي بالمللي ثانية (دالة مساعدة بدل استدعاء Date.now داخل الواجهات).
export function nowMs(): number {
  return Date.now();
}

export function formatEGP(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return `${rounded.toLocaleString("en-US")} ج.م`;
}

export function formatDateAr(ts: number): string {
  return new Intl.DateTimeFormat("ar-EG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(ts));
}

export function daysLeft(ts: number): number {
  return Math.max(0, Math.ceil((ts - Date.now()) / 86_400_000));
}

export function durationLabel(days: number): string {
  if (days === 30) return "شهر (30 يومًا)";
  if (days === 90) return "3 شهور (90 يومًا)";
  if (days === 365) return "سنة (365 يومًا)";
  return `${days} يومًا`;
}
