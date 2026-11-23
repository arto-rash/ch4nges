import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

// Archivo: an industrial grotesque with a width axis. Headings run expanded
// and heavy, body text at normal width. latin-ext covers Azerbaijani.
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin", "latin-ext"], axes: ["wdth"] });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin", "latin-ext"] });

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ch4nges.artoghrul.com";
const DESCRIPTION = "Find forgotten oil and gas wells on historical maps, prove which ones leak methane, and track them until they are sealed.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "CH4NGES · Find forgotten oil and gas wells", template: "%s · CH4NGES" },
  description: DESCRIPTION,
  applicationName: "CH4NGES",
  authors: [{ name: "Team CHINAR" }],
  creator: "Team CHINAR",
  keywords: ["orphan wells", "abandoned wells", "methane", "historical maps", "oil and gas", "Absheron", "Kern County", "Global Sustainability Challenge"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE,
    siteName: "CH4NGES",
    title: "CH4NGES · Find forgotten oil and gas wells",
    description: DESCRIPTION,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "CH4NGES · Find forgotten oil and gas wells",
    description: DESCRIPTION,
  },
  appleWebApp: { capable: true, title: "CH4NGES", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0e1115" },
    { media: "(prefers-color-scheme: light)", color: "#f4f1eb" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className={`${archivo.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
