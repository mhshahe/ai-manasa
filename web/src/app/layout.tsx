import type { Metadata } from "next";
import "./globals.css";
import { ConvexClientProvider } from "@/components/convex-provider";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "منصة البرمجة والذكاء الاصطناعي",
  description: "الصف الثاني الثانوي (البكالوريا المصرية)",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <ConvexClientProvider>
          <SiteHeader />
          {children}
        </ConvexClientProvider>
      </body>
    </html>
  );
}
