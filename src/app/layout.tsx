import type { Metadata } from "next";
import "./globals.css";
import { SITE_CONFIG } from "@/config/site";
import { Election2027Provider } from "@/components/Election2027Provider";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

const FULL_TITLE = `${SITE_CONFIG.title} — ${SITE_CONFIG.tagline}`;
const DESCRIPTION =
  "Nigerian presidential election polling aggregator and accuracy tracker covering 2023 predictions vs. INEC certified results and live 2027 polling.";

export const metadata: Metadata = {
  title: {
    default: FULL_TITLE,
    template: `%s · ${SITE_CONFIG.title}`,
  },
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: SITE_CONFIG.title,
    title: FULL_TITLE,
    description: DESCRIPTION,
    locale: "en_NG",
  },
  twitter: {
    card: "summary_large_image",
    title: FULL_TITLE,
    description: DESCRIPTION,
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans">
        <Election2027Provider>
          <SiteHeader />
          <main className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">{children}</main>
          <SiteFooter />
        </Election2027Provider>
      </body>
    </html>
  );
}
