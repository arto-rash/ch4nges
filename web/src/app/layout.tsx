import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Jost } from "next/font/google";
import { Providers } from "@/components/providers";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

// Jost: geometric, light weights for headlines and spec-sheet numbers.
const jost = Jost({ variable: "--font-jost", subsets: ["latin", "latin-ext"], weight: ["200", "300", "400", "500", "600"] });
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
    { media: "(prefers-color-scheme: dark)", color: "#0e0f10" },
    { media: "(prefers-color-scheme: light)", color: "#e9ebea" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className={`${jost.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
