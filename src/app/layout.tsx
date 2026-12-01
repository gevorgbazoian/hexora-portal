import type { Metadata, Viewport } from "next";
import "./globals.css";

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

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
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
    <html lang="hy" suppressHydrationWarning>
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
        {children}
      </body>
    </html>
  );
}
