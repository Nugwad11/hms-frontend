import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://meridian.health"),
  title: {
    default: "Meridian — Hospital management, on one calm system",
    template: "%s · Meridian",
  },
  description:
    "Meridian unifies patients, clinicians, scheduling, labs, billing and reporting in one secure workspace built for modern hospitals.",
  keywords: [
    "hospital management system",
    "HMS software",
    "electronic health records",
    "clinical workflow",
    "patient scheduling",
  ],
  openGraph: {
    title: "Meridian — Hospital management, on one calm system",
    description:
      "One secure workspace for patients, clinicians, scheduling, labs, billing and reporting.",
    type: "website",
    siteName: "Meridian",
  },
  twitter: {
    card: "summary_large_image",
    title: "Meridian — Hospital management, on one calm system",
    description:
      "One secure workspace for patients, clinicians, scheduling, labs, billing and reporting.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}