import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getServerLocale } from "@/lib/i18n/server";
import { pickLocale } from "@/lib/i18n/dictionaries";
import { LanguageProvider } from "@/components/LanguageProvider";

function resolveMetadataBase(): URL {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (raw) {
    try {
      return new URL(raw.startsWith("http") ? raw : `https://${raw}`);
    } catch {
      // fallback below
    }
  }
  return new URL("http://localhost:3000");
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  const title = pickLocale(
    locale,
    "HEXORA PORTAL — Հրավիրիր սրտանց, կազմակերպիր անթերի",
    "HEXORA PORTAL — Приглашай от души, организуй безупречно",
    "HEXORA PORTAL — Invite warmly, organize effortlessly"
  );
  const description = pickLocale(
    locale,
    "Թվային հրավիրատոմսեր, միջոցառումների ամրագրում և անհատական QR անցագրեր՝ մեկ միասնական հարթակում։",
    "Цифровые пригласительные, бронирование мероприятий и персональные QR-пропуска на одной платформе.",
    "Digital invitations, event reservations, and personal QR passes in one unified platform."
  );
  const ogLocale =
    locale === "ru" ? "ru_RU" : locale === "en" ? "en_US" : "hy_AM";

  return {
    metadataBase: resolveMetadataBase(),
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      locale: ogLocale,
      siteName: "HEXORA PORTAL",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#08090D",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getServerLocale();

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Armenian:wght@400;500;600;700;800&family=Noto+Serif+Armenian:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#08090D] text-[#F5F2EB] antialiased"
      >
        <LanguageProvider initialLocale={locale}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
