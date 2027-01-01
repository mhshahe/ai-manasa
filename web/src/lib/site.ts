// بيانات المنصة والهوية — المصدر الوحيد لكل نصوص العلامة والتواصل.
export const SITE = {
  url: "https://ai-manasa.vercel.app",
  name: "منصة المهندس محمد شاهين",
  shortName: "منصة المهندس شاهين",
  subject: "البرمجة والذكاء الاصطناعي",
  grade: "الصف الثاني الثانوي — البكالوريا المصرية",
  tagline: "منهج البرمجة والذكاء الاصطناعي كاملًا في مكان واحد: شرح مفصل، وشرح تفاعلي مسموع، وتدريبات ومصطلحات.",
  teacher: {
    name: "المهندس محمد محمود شاهين",
    role: "خبير البرمجة والذكاء الاصطناعي",
    org: "وزارة التربية والتعليم — إدارة قلين التعليمية",
    phones: ["01029966799", "01043647668", "01013077856"],
    email: "mhshahen6@gmail.com",
    bio: "خبرة تتجاوز 25 عامًا في نظم المعلومات وهندسة البرمجيات والذكاء الاصطناعي، وقيادة مشاريع التحول الرقمي في مصر والخليج.",
    cvUrl: "https://mhshahe.github.io/cv/",
    portfolioUrl: "https://aiqureo.blogspot.com",
  },
  photo: "/brand/portrait.webp",
  photoAlt: "/brand/portrait-2.webp",
  logo: "/brand/logo.svg",
  // الروابط الخارجية الوحيدة المسموح بها: مواقع وجهات وزارية.
  ministryLinks: [
    {
      label: "مكتبة البكالوريا المصرية — وزارة التربية والتعليم",
      href: "https://ellibrary.moe.gov.eg/EgyptianBaccalaureate/",
    },
    {
      label: "كتاب البرمجة والذكاء الاصطناعي — الجزء الأول (PDF)",
      href: "https://egyptianbaccalaureate.blob.core.windows.net/egyptianbaccalaureate/Programming-ArtificialIntelligence-Ar-EB-part1.pdf",
    },
    {
      label: "كتاب البرمجة والذكاء الاصطناعي — الجزء الثاني (PDF)",
      href: "https://egyptianbaccalaureate.blob.core.windows.net/egyptianbaccalaureate/Programming-ArtificialIntelligence-Ar-EB-part2.pdf",
    },
  ],
} as const;
