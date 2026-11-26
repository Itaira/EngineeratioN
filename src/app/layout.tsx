import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Noto_Sans_Hebrew } from "next/font/google";
import { he } from "@/i18n/he";
import "./globals.css";

// Keynote: one family at extremes. Geist and Geist Mono (Vercel, SIL OFL 1.1), self-hosted by next/font
// at build time, so the browser never calls a font server. See docs/fonts.md.
const geist = Geist({ variable: "--font-geist", subsets: ["latin"], display: "swap" });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" });
// Hebrew, the interface's language: Noto Sans Hebrew (Google, SIL OFL 1.1), variable weight, Hebrew subset
// only (a unicode-range face), so Latin letters and digits still come from Geist. Chosen on screenshots of
// Today's headline: its 800 carries the Keynote statement the way Geist's 700 did (docs/fonts.md).
const hebrew = Noto_Sans_Hebrew({ variable: "--font-hebrew", subsets: ["hebrew"], display: "swap" });

export const metadata: Metadata = {
  title: he.brand,
  description: he.description,
  // A private app behind a passcode: never in a search index.
  robots: { index: false, follow: false },
  // The manifest comes from src/app/manifest.ts. iOS ignores its icons, so the touch icon is explicit.
  icons: { apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Engineeration", statusBarStyle: "black" },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className={`${geist.variable} ${geistMono.variable} ${hebrew.variable} h-full antialiased`}>
      <body className="min-h-full">
        <div className="page-clip min-h-full">{children}</div>
        {/* A fine static grain over the black, so large dark areas read as film rather than flat. */}
        <div aria-hidden="true" className="grain" />
      </body>
    </html>
  );
}
