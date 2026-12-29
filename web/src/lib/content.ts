export type Lesson = {
  code: string;
  titleAr: string;
  siteUrl?: string;
  parmagaUrl?: string;
};

export type Unit = {
  unit: number;
  titleAr: string;
  term: number;
  termLabel: string;
  lessons: Lesson[];
};

export const UNITS: Unit[] = [
  {
    "unit": 1,
    "titleAr": "تكنولوجيا المعلومات والمجتمع",
    "term": 1,
    "termLabel": "الترم الأول — الجزء الأول",
    "lessons": [
      {
        "code": "1-1",
        "titleAr": "تطور تكنولوجيا المعلومات والتحول الاجتماعي",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-1-1/",
        "parmagaUrl": "https://parmaga.com/courses/programming-ai-baccalaureate-2/term-1/chapter-01/lesson-01/"
      },
      {
        "code": "1-2",
        "titleAr": "كيف يعمل الذكاء الاصطناعي",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-1-2/",
        "parmagaUrl": "https://parmaga.com/courses/programming-ai-baccalaureate-2/term-1/chapter-01/lesson-02/"
      },
      {
        "code": "1-3",
        "titleAr": "الذكاء الاصطناعي في الحياة اليومية والصناعة",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-1-3/",
        "parmagaUrl": "https://parmaga.com/courses/programming-ai-baccalaureate-2/term-1/chapter-01/lesson-03/"
      },
      {
        "code": "1-4",
        "titleAr": "القضايا الأخلاقية للذكاء الاصطناعي",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-1-4/",
        "parmagaUrl": "https://parmaga.com/courses/programming-ai-baccalaureate-2/term-1/chapter-01/lesson-04/"
      }
    ]
  },
  {
    "unit": 2,
    "titleAr": "الأمن السيبراني",
    "term": 1,
    "termLabel": "الترم الأول — الجزء الأول",
    "lessons": [
      {
        "code": "2-1",
        "titleAr": "تقنيات التشفير والمصادقة",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-2-1/",
        "parmagaUrl": "https://parmaga.com/courses/programming-ai-baccalaureate-2/term-1/chapter-02/lesson-01/"
      },
      {
        "code": "2-2",
        "titleAr": "تصميم أمن الشبكات",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-2-2/",
        "parmagaUrl": "https://parmaga.com/courses/programming-ai-baccalaureate-2/term-1/chapter-02/lesson-02/"
      },
      {
        "code": "2-3",
        "titleAr": "الاستجابة للحوادث وإدارة المخاطر",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-2-3/",
        "parmagaUrl": "https://parmaga.com/courses/programming-ai-baccalaureate-2/term-1/chapter-02/lesson-03/"
      }
    ]
  },
  {
    "unit": 3,
    "titleAr": "تطبيقات الويب",
    "term": 1,
    "termLabel": "الترم الأول — الجزء الأول",
    "lessons": [
      {
        "code": "3-1",
        "titleAr": "البنية العامة لتطبيقات الويب",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-3-1/",
        "parmagaUrl": "https://parmaga.com/courses/programming-ai-baccalaureate-2/term-1/chapter-03/lesson-01/"
      },
      {
        "code": "3-2",
        "titleAr": "طرق الاتصال في تطبيقات الويب",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-3-2/",
        "parmagaUrl": "https://parmaga.com/courses/programming-ai-baccalaureate-2/term-1/chapter-03/lesson-02/"
      },
      {
        "code": "3-3",
        "titleAr": "أساسيات تكنولوجيا الواجهة الأمامية",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-3-3/",
        "parmagaUrl": "https://parmaga.com/courses/programming-ai-baccalaureate-2/term-1/chapter-03/lesson-03/"
      }
    ]
  },
  {
    "unit": 4,
    "titleAr": "تصميم الويب والوسائط",
    "term": 1,
    "termLabel": "الترم الأول — الجزء الأول",
    "lessons": [
      {
        "code": "4-1",
        "titleAr": "أنواع الوسائط وخصائصها",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-4-1/",
        "parmagaUrl": "https://parmaga.com/courses/programming-ai-baccalaureate-2/term-1/chapter-04/lesson-01/"
      },
      {
        "code": "4-2",
        "titleAr": "تصميم المعلومات وتجربة المستخدم",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-4-2/",
        "parmagaUrl": "https://parmaga.com/courses/programming-ai-baccalaureate-2/term-1/chapter-04/lesson-02/"
      },
      {
        "code": "4-3",
        "titleAr": "أساليب تقييم المواقع الإلكترونية",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-4-3/",
        "parmagaUrl": "https://parmaga.com/courses/programming-ai-baccalaureate-2/term-1/chapter-04/lesson-03/"
      },
      {
        "code": "4-4",
        "titleAr": "عملية التحسين التكراري للمواقع",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-4-4/",
        "parmagaUrl": "https://parmaga.com/courses/programming-ai-baccalaureate-2/term-1/chapter-04/lesson-04/"
      }
    ]
  },
  {
    "unit": 5,
    "titleAr": "جمع البيانات وتنقيتها",
    "term": 2,
    "termLabel": "الترم الثاني — الجزء الثاني",
    "lessons": [
      {
        "code": "5-1",
        "titleAr": "طرق جمع البيانات",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-5-1/"
      },
      {
        "code": "5-2",
        "titleAr": "تنقية البيانات وتحويلها",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-5-2/"
      },
      {
        "code": "5-3",
        "titleAr": "البيانات المفتوحة وواجهات برمجة التطبيقات",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-5-3/"
      }
    ]
  },
  {
    "unit": 6,
    "titleAr": "التحليل والتواصل",
    "term": 2,
    "termLabel": "الترم الثاني — الجزء الثاني",
    "lessons": [
      {
        "code": "6-1",
        "titleAr": "الاستدلال الإحصائي",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-6-1/"
      },
      {
        "code": "6-2",
        "titleAr": "استخدام تحليل الانحدار وتقييمه",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-6-2/"
      },
      {
        "code": "6-3",
        "titleAr": "تمثيل البيانات المرئي والتواصل",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-6-3/"
      }
    ]
  },
  {
    "unit": 7,
    "titleAr": "التعلّم الآلي والذكاء الاصطناعي",
    "term": 2,
    "termLabel": "الترم الثاني — الجزء الثاني",
    "lessons": [
      {
        "code": "7-1",
        "titleAr": "أساسيات التعلّم الآلي",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-7-1/"
      },
      {
        "code": "7-2",
        "titleAr": "الشبكات العصبية والتعلّم العميق",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-7-2/"
      },
      {
        "code": "7-3",
        "titleAr": "نماذج اللغة الكبيرة والذكاء التوليدي",
        "siteUrl": "https://elbakalorya.com/dars-bermaga-7-3/"
      }
    ]
  }
];

export const LEVELS = [
  { slug: 'secondary-2', titleAr: 'الصف الثاني الثانوي (البكالوريا)', order: 1 },
];