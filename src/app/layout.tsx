import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Nunito_Sans, Plus_Jakarta_Sans } from "next/font/google";
import { AppShell } from "@/components/shared/app-shell";
import { Providers } from "@/components/providers";
import "./globals.css";

const bodyFont = Nunito_Sans({ variable: "--font-body", subsets: ["latin"], display: "swap" });
const headingFont = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#ECAEC7",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const SITE_URL = "https://bless-reviewer.vercel.app";
const SITE_TITLE = "Bless — Your Offline Study Companion";
const SITE_DESCRIPTION =
  "Turn your reviewers into interactive quizzes. Study anywhere, at your own pace, even without internet after offline preparation. Free and open source.";
const OG_IMAGE_URL = `${SITE_URL}/opengraph-image`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s · Bless",
  },
  description: SITE_DESCRIPTION,
  applicationName: "Bless",
  alternates: {
    canonical: `${SITE_URL}/`,
  },
  appleWebApp: {
    capable: true,
    title: "Bless",
    statusBarStyle: "default",
  },
  icons: {
    icon: "/brand/bless-icon.svg",
    apple: "/brand/bless-logo-square.svg",
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: `${SITE_URL}/`,
    siteName: "Bless",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: OG_IMAGE_URL,
        width: 1200,
        height: 630,
        alt: SITE_TITLE,
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE_URL],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${bodyFont.variable} ${headingFont.variable}`}
    >
      <body>
        <Providers>
          <Suspense fallback={<main className="min-h-svh bg-background" aria-busy="true" />}>
            <AppShell>{children}</AppShell>
          </Suspense>
        </Providers>
      </body>
    </html>
  );
}
