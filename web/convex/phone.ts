// تطبيع أرقام التليفون المصرية: يقبل 01012345678 أو +201012345678 أو 201012345678
// ويعيد الصيغة المحلية 01xxxxxxxxx، أو null إذا لم يكن رقمًا صحيحًا.
export function normalizePhone(raw: string): string | null {
  let digits = raw.replace(/[^\d]/g, "");
  if (digits.startsWith("0020")) digits = digits.slice(4);
  else if (digits.startsWith("20") && digits.length === 12) digits = digits.slice(2);
  if (/^1[0125]\d{8}$/.test(digits)) digits = "0" + digits;
  if (!/^01[0125]\d{8}$/.test(digits)) return null;
  return digits;
}
