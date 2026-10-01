import "./globals.css";
import type { Metadata, Viewport } from "next";
import { ReduxProvider } from "@/components/providers/redux-provider";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  title: {
    default: "DigitaSuite - Platform Ekosistem Bisnis Terpadu & Modular Cloud",
    template: "%s | DigitaSuite",
  },
  description:
    "Portal terintegrasi percepatan digitalisasi bisnis. Solusi lengkap untuk seluruh sektor usaha di Indonesia.",
  keywords: [
    "DigitaSuite",
    "DigitaLink",
    "DigiPoS",
    "DigiStock",
    "CashDigi",
    "DigiHR",
    "DigiTax",
    "DigiLegal",
    "enterprise modular saas",
    "aplikasi bisnis terpadu",
    "software erp indonesia",
    "pos kasir multi cabang",
    "manajemen inventori gudang",
    "pembukuan kas otomatis",
    "hr payroll absensi online",
    "aplikasi pajak bisnis",
    "layanan legalitas usaha",
  ],
  authors: [
    {
      name: "PT DigitaLink Global Integration Innovation",
      url: "https://digitalinkglobal.id",
    },
  ],
  creator: "PT DigitaLink Global Integration Innovation",
  publisher: "PT DigitaLink Global Integration Innovation",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  ),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "DigitaSuite - Platform Ekosistem Bisnis Terpadu & Modular Cloud",
    description:
      "Portal terintegrasi percepatan digitalisasi bisnis. Solusi lengkap untuk seluruh sektor usaha di Indonesia.",
    url: "http://localhost:3000",
    siteName: "DigitaSuite by DigitaLink",
    locale: "id_ID",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "DigitaSuite - Platform Ekosistem Bisnis Terpadu & Modular Cloud",
    description:
      "Portal terintegrasi percepatan digitalisasi bisnis. Solusi lengkap untuk seluruh sektor usaha di Indonesia.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  icons: {
    icon: "/logo.svg",
    shortcut: "/logo.svg",
    apple: "/logo.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "DigitaSuite",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Cloud, Web Browser, Android, iOS",
    description:
      "Satu pintu platform bisnis terpadu untuk Kasir Cloud (DigiPoS), Manajemen Stok (DigiStock), dan Pembukuan Kas (CashDigi).",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "IDR",
      description: "Free Trial 14 Hari",
    },
    provider: {
      "@type": "Organization",
      name: "PT DigitaLink Global Integration Innovation",
      url: "https://digitalinkglobal.id",
    },
  };

  return (
    <html lang="id" className="light scroll-smooth overflow-x-hidden w-full max-w-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800;1,900&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body
        className="font-sans bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-screen transition-colors duration-200 antialiased overflow-x-hidden w-full max-w-full"
      >
        <ReduxProvider>{children}</ReduxProvider>
      </body>
    </html>
  );
}
