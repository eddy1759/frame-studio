import type { Metadata } from "next";
import LandingClient from "@/components/LandingPage";

export const metadata: Metadata = {
  title: "Frame Studio | Professional Media Framing & AI Compositing",
  description: "Elevate your photography with cinematic digital frames. Professional-grade framing engine, AI-powered compositing, and secure collection management for creators.",
  keywords: ["photo framing", "digital frames", "AI compositing", "photography tools", "media management", "360 photo framing"],
  openGraph: {
    title: "Frame Studio | Professional Media Framing",
    description: "Transform your digital memories into professional-grade masterpieces with our cinematic framing engine.",
    type: "website",
    siteName: "Frame Studio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Frame Studio | Professional Media Framing",
    description: "Professional-grade framing engine and AI-powered compositing tools.",
  },
};

export default function Home() {
  return <LandingClient />;
}
