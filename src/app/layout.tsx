import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter, Newsreader } from "next/font/google";
import { bioFontVars } from "@/components/bioFonts";
import { CookieConsent } from "@/components/CookieConsent";
import { DialogHost } from "@/components/Dialogs";
import { Dither } from "@/components/Dither";
import { StaleTab } from "@/components/StaleTab";
import "./globals.css";

export const metadata: Metadata = {
  title: "Capybaroar",
  description: "Schedule every post from one place.",
  applicationName: "Capybaroar",
};

// Served from our own domain with the page (no Google request before the first paint), with a size-matched fallback
// so text doesn't jump when the font arrives.
const inter = Inter({ subsets: ["latin"], axes: ["opsz"], display: "swap", variable: "--font-inter" });
const serif = Newsreader({ subsets: ["latin"], axes: ["opsz"], display: "swap", variable: "--font-newsreader" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], display: "swap", variable: "--font-plex-mono" });

export const viewport: Viewport = { themeColor: "#fdfcfc" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The app layout's RailScript may mark <html> collapsed before React hydrates it.
    <html lang="en" suppressHydrationWarning className={`h-full ${inter.variable} ${serif.variable} ${mono.variable} ${bioFontVars}`}>
      <body className="min-h-full font-sans antialiased">
        <Dither />
        {children}
        <DialogHost />
        <StaleTab />
        <CookieConsent />
      </body>
    </html>
  );
}
