import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ConvexClientProvider } from "@/components/convex-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PwaRegister } from "@/components/pwa-register";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} | ${SITE.subject}`,
    template: `%s | ${SITE.name}`,
  },
  description: `${SITE.tagline} — إعداد وتقديم ${SITE.teacher.name}، ${SITE.teacher.role}.`,
  applicationName: SITE.name,
  manifest: "/manifest.webmanifest",
  keywords: [
    "البرمجة والذكاء الاصطناعي",
    "البكالوريا المصرية",
    "الصف الثاني الثانوي",
    "منصة المهندس محمد شاهين",
    "شرح تفاعلي",
    "اختبر نفسك",
  ],
  appleWebApp: {
    capable: true,
    title: SITE.shortName,
    statusBarStyle: "default",
  },
  openGraph: {
    type: "website",
    locale: "ar_EG",
    siteName: SITE.name,
    title: `${SITE.name} | ${SITE.subject}`,
    description: SITE.tagline,
  },
};

export const viewport: Viewport = {
  themeColor: "#0a1d37",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen overflow-x-hidden bg-cream text-ink antialiased">
        <ConvexClientProvider>
          <SiteHeader />
          <div className="flex min-h-[calc(100vh-4rem)] flex-col">
            <div className="flex-1">{children}</div>
            <SiteFooter />
          </div>
          <PwaRegister />
        </ConvexClientProvider>
      </body>
    </html>
  );
}
