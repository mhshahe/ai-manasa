// قواعد التحقق المشتركة بين صفحتَي الدخول والتسجيل في الواجهة.

// أدنى طول لكلمة السر — يطابق DEFAULT_MIN_PASSWORD_LENGTH في Convex Auth (10).
export const MIN_PASSWORD_LENGTH = 10;

export const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// تطبيع أرقام التليفون المصرية: 01012345678 / +201012345678 / 201012345678 → 01012345678
export function normalizePhone(raw: string): string | null {
  let digits = raw.replace(/[^\d]/g, "");
  if (digits.startsWith("0020")) digits = digits.slice(4);
  else if (digits.startsWith("20") && digits.length === 12) digits = digits.slice(2);
  if (/^1[0125]\d{8}$/.test(digits)) digits = "0" + digits;
  if (!/^01[0125]\d{8}$/.test(digits)) return null;
  return digits;
}

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}
