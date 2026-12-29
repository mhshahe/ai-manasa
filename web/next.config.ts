import type { NextConfig } from "next";

// نطاقات المعاينة المسموح لها باستخدام موارد التطوير (تُضبط عبر DEV_ORIGINS).
// مثال: DEV_ORIGINS=my-preview.example.com
const devOrigins = (process.env.DEV_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: devOrigins,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
