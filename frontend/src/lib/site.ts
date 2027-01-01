export const siteURL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://waktunya.bikinevents.com"
).replace(/\/+$/, "");

export const siteName = "waktunya";

export const siteTitle = "waktunya — Hitung mundur acara online, segera hadir";

export const siteDescription =
  "waktunya masih dalam tahap uji coba dan segera hadir. Coba buat halaman hitung mundur untuk webinar, peluncuran produk, flash sale, ulang tahun, dan momen penting lainnya. Gratis hanya selama masa uji coba, tanpa daftar akun, siap dibagikan atau dipasang di website. Part of bikinevents.com.";

export const ogImage = {
  url: "/og-image.png",
  width: 1200,
  height: 630,
  alt: "waktunya — hitung mundur acara online, segera hadir, part of bikinevents",
};
