// أنواع مشتركة بين لوحة المدير وأجزائها (تطابق ما يعيده billing.adminOverview).

export type PlanRow = {
  _id: string;
  title: string;
  description: string;
  price: number;
  durationDays: number;
  lessonSlugs: string[];
  quizSlugs: string[];
  active: boolean;
  order: number;
};

export type SubRow = {
  _id: string;
  userId: string;
  title: string;
  price: number;
  durationDays: number;
  startsAt: number;
  expiresAt: number;
  lessonSlugs: string[];
  quizSlugs: string[];
  paymentMethod: string;
  note: string;
  createdAt: number;
  student: {
    name: string | null;
    username: string | null;
    phone: string | null;
  };
};

export type SettingsRow = {
  paywallEnabled: boolean;
  freeLessonSlugs: string[];
  freeQuizSlugs: string[];
  subscribeNote: string;
};

export type StudentOption = {
  _id: string;
  name: string | null;
  username: string | null;
  phone: string | null;
  email: string | null;
  role: "student" | "admin";
  blocked: boolean;
  referralCode: string | null;
  referredByName: string | null;
  referrals: number;
  createdAt: number | null;
};

export type DiscountRow = {
  _id: string;
  code: string;
  percent: number;
  active: boolean;
  maxUses: number | null;
  uses: number;
  expiresAt: number | null;
  note: string;
  createdAt: number;
};

export type RequestRow = {
  _id: string;
  userId: string;
  title: string;
  price: number;
  durationDays: number;
  lessonSlugs: string[];
  quizSlugs: string[];
  paymentMethod: string;
  note: string;
  adminNote: string;
  status: "pending" | "approved" | "rejected";
  createdAt: number;
  reviewedAt: number | null;
  screenshotUrl: string | null;
  student: {
    name: string | null;
    username: string | null;
    phone: string | null;
  };
};

export type ResetRequestRow = {
  _id: string;
  userId: string;
  createdAt: number;
  student: {
    name: string | null;
    username: string | null;
    phone: string | null;
  };
};

export type AuditRow = {
  _id: string;
  action: string;
  details: string;
  createdAt: number;
  adminName: string | null;
};

export type Overview = {
  settings: SettingsRow;
  plans: PlanRow[];
  subscriptions: SubRow[];
  students: StudentOption[];
  requests: RequestRow[];
  resetRequests: ResetRequestRow[];
  auditLog: AuditRow[];
  discountCodes: DiscountRow[];
  stats: {
    attempts: number;
    pendingRequests: number;
    pendingResets: number;
  };
};

export const PAYMENT_METHODS = [
  "نقدي",
  "فودافون كاش",
  "إنستاباي",
  "تحويل بنكي",
  "أخرى",
];

export function saveErrorText(code: string): string {
  switch (code) {
    case "INVALID_TITLE":
      return "اكتب اسمًا واضحًا (2 إلى 80 حرفًا).";
    case "INVALID_PRICE":
      return "اكتب قيمة صحيحة (صفر أو أكثر).";
    case "INVALID_DURATION":
      return "اكتب مدة صحيحة بالأيام (رقم صحيح من 1 إلى 3650).";
    case "NO_ITEMS":
      return "اختر درسًا واحدًا على الأقل أو اختبارًا واحدًا على الأقل.";
    case "INVALID_SLUG":
      return "بيانات الدروس غير صحيحة. أعد المحاولة.";
    case "STUDENT_NOT_FOUND":
      return "الطالب غير موجود. حدّث الصفحة وحاول مرة أخرى.";
    case "NOT_FOUND":
      return "العنصر غير موجود. حدّث الصفحة.";
    case "INVALID_CODE":
      return "اكتب كود خصم صحيحًا (3 إلى 24 حرفًا إنجليزيًا كبيرًا أو أرقامًا).";
    case "CODE_TAKEN":
      return "هذا الكود موجود بالفعل. اختر كودًا آخر.";
    case "INVALID_PERCENT":
      return "نسبة الخصم يجب أن تكون رقمًا صحيحًا من 1 إلى 100.";
    case "INVALID_MAX_USES":
      return "حد الاستخدام غير صحيح.";
    case "INVALID_EXPIRY":
      return "تاريخ الانتهاء غير صحيح.";
    case "ALREADY_REVIEWED":
      return "تمت مراجعة هذا الطلب بالفعل. حدّث الصفحة.";
    case "CANNOT_BLOCK_SELF":
      return "لا يمكنك إيقاف حسابك.";
    case "CANNOT_BLOCK_ADMIN":
      return "لا يمكن إيقاف حساب مدير.";
    case "PASSWORD_LENGTH":
      return "كلمة السر الجديدة يجب أن تكون من 10 إلى 128 حرفًا.";
    case "PASSWORD_WHITESPACE":
      return "كلمة السر لا تبدأ ولا تنتهي بمسافة.";
    case "PASSWORD_TOO_COMMON":
      return "كلمة السر شائعة جدًا. اختر كلمة أقوى.";
    case "RESET_FAILED":
      return "تعذّر تغيير كلمة السر. حاول مرة أخرى.";
    case "FILE_TOO_LARGE":
      return "حجم الملف أكبر من 2 ميجابايت.";
    case "INVALID_FILE":
      return "الملف ليس صفحة HTML صحيحة.";
    case "FILE_NOT_FOUND":
      return "لم يُعثر على الملف المرفوع. أعد المحاولة.";
    case "FORBIDDEN":
    case "NOT_SIGNED_IN":
      return "هذه العملية للمدير فقط.";
    default:
      return "تعذّر الحفظ. حاول مرة أخرى.";
  }
}
