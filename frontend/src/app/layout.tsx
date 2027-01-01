import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "waktunya.bikinevents.com | Momen penting, dihitung bersama",
  description:
    "Buat halaman hitung mundur untuk webinar, peluncuran, flash sale, dan momen spesialmu di waktunya.bikinevents.com. Part of bikinevents.com.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
