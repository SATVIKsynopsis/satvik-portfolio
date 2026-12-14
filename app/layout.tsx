import type { Metadata, Viewport } from "next";
import { Open_Sans } from "next/font/google";
import SiteAnalytics from "@/components/SiteAnalytics";
import { profile, socials } from "@/lib/portfolio";
import "./globals.css";

const openSans = Open_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-open-sans",
  display: "swap",
});

const description = profile.tagline;

export const metadata: Metadata = {
  ...(profile.siteUrl ? { metadataBase: new URL(profile.siteUrl) } : {}),
  title: "Satvik's Portfolio",
  description,
  authors: [{ name: profile.name }],
  keywords: ["Satvik Upadhyaya", "Rust", "compiler engineering", "rustc", "HIR", "MIR", "MetaCall", "GSoC 2026", "ICU4X", "systems programming"],
  openGraph: { type: "website", title: profile.name, description },
  twitter: { card: "summary", title: profile.name, description },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#111111" },
  ],
};

// Runs before paint: pick theme, mark JS, skip loader after the first visit this session.
const bootScript = `(function(){try{var d=document.documentElement;d.classList.add('js');var t=localStorage.getItem('theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');d.setAttribute('data-theme',t);if(sessionStorage.getItem('seen'))d.setAttribute('data-seen','');sessionStorage.setItem('seen','1')}catch(e){}})()`;

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  jobTitle: profile.role,
  email: `mailto:${profile.email}`,
  sameAs: Object.values(socials).filter(Boolean),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={openSans.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }} />
      </head>
      <body>
        {children}
        <SiteAnalytics />
      </body>
    </html>
  );
}
