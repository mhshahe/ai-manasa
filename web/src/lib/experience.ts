// الخبرة العملية في البرمجة — قسم Qureo: كورسان تفاعليان كاملان (JavaScript وPython).
// المحتوى ملفات ثابتة في public/qureo، والحماية (نسخ/طباعة للمدير فقط) عبر حارس Qureo.

export type QureoCourse = {
  id: "javascript" | "python";
  title: string;
  titleEn: string;
  emoji: string;
  summary: string;
  lessons: number;
  exercises: number;
  href: string;
  features: string[];
};

export const QUREO_COURSES: QureoCourse[] = [
  {
    id: "javascript",
    title: "كورس جافاسكريبت",
    titleEn: "JavaScript",
    emoji: "🟨",
    summary:
      "من الأساسيات والدوال إلى المصفوفات والكائنات وDOM والمشاريع العملية، مع اختبارات نهائية نظرية وعملية.",
    lessons: 54,
    exercises: 542,
    href: "/qureo/javascript/index.html",
    features: ["أمثلة كود تعمل أمامك", "تصحيح آلي فوري", "مشاريع تطبيقية", "مراجعات واختبارات"],
  },
  {
    id: "python",
    title: "كورس بايثون",
    titleEn: "Python",
    emoji: "🐍",
    summary:
      "من أول برنامج حتى البرمجة الكائنية والمشاريع المتكاملة، مع تشغيل بايثون داخل المتصفح دون إنترنت.",
    lessons: 25,
    exercises: 262,
    href: "/qureo/python/index.html",
    features: ["تشغيل بايثون في المتصفح", "أخطاء شائعة محلولة", "تمارين ومشاريع", "اختبار نهائي للمسار"],
  },
];
