import type { MetadataRoute } from "next";
import { UNITS } from "@/lib/content";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE.url;
  const now = new Date();
  const staticPaths: { path: string; priority: number; freq: "daily" | "weekly" | "monthly" }[] = [
    { path: "", priority: 1, freq: "weekly" },
    { path: "/units", priority: 0.9, freq: "weekly" },
    { path: "/experience", priority: 0.8, freq: "weekly" },
    { path: "/glossary", priority: 0.8, freq: "weekly" },
    { path: "/flashcards", priority: 0.7, freq: "weekly" },
    { path: "/downloads", priority: 0.4, freq: "monthly" },
    { path: "/pricing", priority: 0.8, freq: "weekly" },
    { path: "/exams", priority: 0.7, freq: "weekly" },
    { path: "/search", priority: 0.6, freq: "monthly" },
    { path: "/faq", priority: 0.5, freq: "monthly" },
    { path: "/about", priority: 0.5, freq: "monthly" },
  ];

  return [
    ...staticPaths.map((p) => ({
      url: `${base}${p.path}`,
      lastModified: now,
      changeFrequency: p.freq,
      priority: p.priority,
    })),
    ...UNITS.map((u) => ({
      url: `${base}/units/${u.unit}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...UNITS.flatMap((u) =>
      u.lessons.map((l) => ({
        url: `${base}/lessons/${l.code}`,
        lastModified: now,
        changeFrequency: "monthly" as const,
        priority: 0.6,
      })),
    ),
  ];
}
