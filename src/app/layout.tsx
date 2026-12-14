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

export const metadata: Metadata = {
  title: {
    default: "Bless — Offline Study Companion",
    template: "%s · Bless",
  },
  description:
    "Your personal offline study companion. Import existing reviewers or prepare custom study prompts locally with Bless.",
  applicationName: "Bless",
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
    title: "Bless — Offline Study Companion",
    description:
      "Your personal offline study companion. Import existing reviewers or prepare custom study prompts locally.",
    siteName: "Bless",
    type: "website",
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
