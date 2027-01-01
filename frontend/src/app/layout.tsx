import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ogImage, siteDescription, siteName, siteTitle, siteURL } from "@/lib/site";

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${siteURL}/#organization`,
      name: "bikinevents",
      alternateName: siteName,
      url: siteURL,
      logo: {
        "@type": "ImageObject",
        url: `${siteURL}/logo.svg`,
      },
      description: siteDescription,
      sameAs: ["https://bikinevents.com"],
    },
    {
      "@type": "WebSite",
      "@id": `${siteURL}/#website`,
      url: siteURL,
      name: siteName,
      description: siteDescription,
      inLanguage: "id-ID",
      publisher: { "@id": `${siteURL}/#organization` },
    },
    {
      "@type": "WebApplication",
      "@id": `${siteURL}/#webapp`,
      name: siteName,
      url: siteURL,
      description: siteDescription,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      inLanguage: "id-ID",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "IDR",
      },
      publisher: { "@id": `${siteURL}/#organization` },
    },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(siteURL),
  title: {
    default: siteTitle,
    template: "%s | waktunya",
  },
  description: siteDescription,
  applicationName: siteName,
  keywords: [
    "waktunya",
    "waktunya.bikinevents.com",
    "hitung mundur online",
    "countdown online",
    "countdown gratis",
    "hitung mundur acara",
    "countdown event",
    "countdown webinar",
    "countdown peluncuran produk",
    "countdown flash sale",
    "timer online",
    "embed countdown",
    "widget countdown",
    "bikinevents",
  ],
  authors: [{ name: "bikinevents", url: "https://bikinevents.com" }],
  creator: "bikinevents",
  publisher: "bikinevents",
  category: "Web Application",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: "/",
    siteName,
    title: siteTitle,
    description:
      "Countdown cantik untuk peluncuran, webinar, flash sale, atau momen apa pun yang layak ditunggu. Gratis, tanpa daftar akun, bisa dibagikan atau dipasang di website.",
    images: [ogImage],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description:
      "Countdown cantik untuk peluncuran, webinar, flash sale, atau momen apa pun yang layak ditunggu. Gratis, tanpa daftar akun.",
    images: [
      {
        url: ogImage.url,
        alt: ogImage.alt,
        width: ogImage.width,
        height: ogImage.height,
      },
    ],
  },
  icons: {
    icon: [
      { url: "/logo-mark.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: ["/logo-mark.svg"],
    apple: [
      { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#b38252" },
    { media: "(prefers-color-scheme: dark)", color: "#1f1813" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
          }}
          type="application/ld+json"
        />
      </body>
    </html>
  );
}
