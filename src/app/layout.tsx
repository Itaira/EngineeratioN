import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, IBM_Plex_Sans_Hebrew } from "next/font/google";
import "./globals.css";

// Keynote: one family at extremes. Geist and Geist Mono (Vercel, SIL OFL 1.1), self-hosted by next/font
// at build time, so the browser never calls a font server. See docs/fonts.md.
const geist = Geist({ variable: "--font-geist", subsets: ["latin"], display: "swap" });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" });
// Hebrew glosses and course names: IBM Plex Sans Hebrew (IBM, SIL OFL 1.1), Hebrew subset only, so the
// file loads only on a page that shows Hebrew. A rational, technical grotesque that sits beside Geist.
const plexHebrew = IBM_Plex_Sans_Hebrew({ variable: "--font-hebrew", subsets: ["hebrew"], weight: ["400", "500", "600"], display: "swap", preload: false });

export const metadata: Metadata = {
  title: "Engineeration",
  description: "A fresh daily drop of electrical engineering, the wider world, tech news and founder thinking.",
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
    <html lang="en" className={`${geist.variable} ${geistMono.variable} ${plexHebrew.variable} h-full antialiased`}>
      <body className="min-h-full">
        {children}
        {/* A fine static grain over the black, so large dark areas read as film rather than flat. */}
        <div aria-hidden="true" className="grain" />
      </body>
    </html>
  );
}
