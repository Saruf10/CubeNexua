import type { Metadata, Viewport } from "next";
import { Inter, Sora } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  display: "swap",
  weight: ["300", "400", "500", "600", "700"],
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
  "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "CUBE Nexus — Every File. Every Format. One Platform.",
    template: "%s · CUBE Nexus",
  },
  description:
    "Convert, compress and manage documents, PDFs, images, spreadsheets and presentations in one secure workspace. Built for CUBE, IIT Madras.",
  applicationName: "CUBE Nexus",
  keywords: [
    "file conversion",
    "PDF to Word",
    "Word to PDF",
    "image converter",
    "document processing",
    "CUBE Nexus",
    "IIT Madras",
  ],
  authors: [{ name: "CUBE Nexus" }],
  creator: "CUBE Nexus",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: "CUBE Nexus",
    title: "CUBE Nexus — Every File. Every Format. One Platform.",
    description:
      "A unified, secure workspace for document, PDF, image, spreadsheet and presentation conversion.",
  },
  twitter: {
    card: "summary_large_image",
    title: "CUBE Nexus",
    description:
      "Every file. Every format. One intelligent conversion platform.",
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
    apple: "/apple-icon.png",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAFAFA" },
    { media: "(prefers-color-scheme: dark)", color: "#09090B" },
  ],
};

const themeScript = `(function(){try{var t=localStorage.getItem("cube-nexus-theme");if(t==="dark"){document.documentElement.classList.add("dark")}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={`${inter.variable} ${sora.variable} flex min-h-screen flex-col`}>
        <SiteHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
      </body>
    </html>
  );
}
