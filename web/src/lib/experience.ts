// الخبرة العملية في البرمجة: مسارات جاهزة لاستقبال المحتوى.
// املأ الحقول لكل مسار (الوصف + الأقسام) وسيظهر المحتوى تلقائيًا في /experience.

export type ExperienceSection = {
  title: string;
  // نص عادي (سطر لكل فقرة) — لا يُستخدم HTML خام.
  paragraphs: string[];
  // أمثلة كود اختيارية (تُعرض داخل مربع كود).
  code?: string;
};

export type ExperienceTrack = {
  id: string;
  title: string;
  level?: string;
  summary?: string;
  sections: ExperienceSection[];
};

export const EXPERIENCE_TRACKS: ExperienceTrack[] = [
  {
    id: "javascript-level-1",
    title: "JavaScript — المستوى الأول",
    level: "المستوى 1",
    summary: "",
    sections: [],
  },
  {
    id: "javascript-level-2",
    title: "JavaScript — المستوى الثاني",
    level: "المستوى 2",
    summary: "",
    sections: [],
  },
  {
    id: "javascript-level-3",
    title: "JavaScript — المستوى الثالث",
    level: "المستوى 3",
    summary: "",
    sections: [],
  },
  {
    id: "python",
    title: "Python",
    level: "المسار الكامل",
    summary: "",
    sections: [],
  },
];
