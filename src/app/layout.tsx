import type { Metadata, Viewport } from "next";
import "./globals.css";

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: "HEXORA PORTAL — Հրավիրիր սրտանց, կազմակերպիր անթերի",
  description:
    "Թվային հրավիրատոմսեր, միջոցառումների ամրագրում և անհատական QR անցագրեր՝ մեկ միասնական հարթակում։",
  openGraph: {
    title: "HEXORA PORTAL — Հրավիրիր սրտանց, կազմակերպիր անթերի",
    description:
      "Թվային հրավիրատոմսեր, միջոցառումների ամրագրում և անհատական QR անցագրեր՝ մեկ միասնական հարթակում։",
    type: "website",
    locale: "hy_AM",
    siteName: "HEXORA PORTAL",
  },
  twitter: {
    card: "summary_large_image",
    title: "HEXORA PORTAL — Հրավիրիր սրտանց, կազմակերպիր անթերի",
    description:
      "Թվային հրավիրատոմսեր, միջոցառումների ամրագրում և անհատական QR անցագրեր՝ մեկ միասնական հարթակում։",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#08090D",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="hy">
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
      <body className="min-h-screen bg-[#08090D] text-[#F5F2EB] antialiased">
        {children}
      </body>
    </html>
  );
}
