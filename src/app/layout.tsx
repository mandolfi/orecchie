import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { I18nProvider } from "@/i18n/client";
import { getT, requestLocale } from "@/i18n/server";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], weight: ["500", "600", "700"], style: ["normal", "italic"] });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: "Orecchie", description: t("common.tagline"), applicationName: "Orecchie" };
}

export const viewport: Viewport = { themeColor: "#F6F1E7" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await requestLocale();
  return (
    <html lang={locale} className={`${inter.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="min-h-full">
        <I18nProvider locale={locale}>{children}</I18nProvider>
      </body>
    </html>
  );
}
