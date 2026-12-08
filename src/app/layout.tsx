import type { Metadata } from "next";
import {
  DM_Sans,
  Fira_Code,
  IBM_Plex_Mono,
  Inter,
  JetBrains_Mono,
  Nunito_Sans,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { BrandingProvider } from "@/components/branding-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

const nunitoSans = Nunito_Sans({
  variable: "--font-nunito-sans",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
});

const firaCode = Fira_Code({
  variable: "--font-fira-code",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ITSM & ITAM Platform",
  description:
    "Unified IT Service Management & IT Asset Management Platform",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const fontVariables = [
    plusJakarta.variable,
    inter.variable,
    dmSans.variable,
    nunitoSans.variable,
    jetbrainsMono.variable,
    ibmPlexMono.variable,
    firaCode.variable,
  ].join(" ");

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fontVariables} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <NuqsAdapter>
            <BrandingProvider>
              <TooltipProvider>{children}</TooltipProvider>
              <Toaster />
            </BrandingProvider>
          </NuqsAdapter>
        </ThemeProvider>
      </body>
    </html>
  );
}
