import type { Metadata } from "next";
import { AboutScreen } from "@/features/about/about-screen";

export const metadata: Metadata = {
  title: "About Bless",
  description:
    "The personal story behind Bless, its purpose, and how you can contribute to the open-source offline study companion.",
};

export default function AboutPage() {
  return <AboutScreen />;
}
