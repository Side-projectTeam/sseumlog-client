import { GoogleAnalytics } from "@next/third-parties/google";
import localFont from "next/font/local";

import { Providers } from "@/components/providers";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { OfflineBanner } from "@/components/pwa/offline-banner";
import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";
import { Toaster } from "@/components/ui/toast";

import type { Metadata, Viewport } from "next";
import "./globals.css";

const pretendard = localFont({
  src: "../../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2",
  variable: "--font-pretendard",
  weight: "45 920",
  display: "swap",
});

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

export const metadata: Metadata = {
  title: "씀 LOG",
  description: "씀 LOG",
  applicationName: "씀 LOG",
  appleWebApp: {
    capable: true,
    title: "씀 LOG",
    statusBarStyle: "black-translucent",
  },
  icons: {
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#5d5ef7",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${pretendard.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Providers>
          <OfflineBanner />
          {children}
        </Providers>
        <ServiceWorkerRegister />
        <InstallPrompt />
        <Toaster />
      </body>
      {/* 측정 ID는 Vercel Production 환경 변수에만 넣어서 운영에서만 수집한다. (미리보기·로컬은 수집 안 함) */}
      {GA_ID && <GoogleAnalytics gaId={GA_ID} />}
    </html>
  );
}
