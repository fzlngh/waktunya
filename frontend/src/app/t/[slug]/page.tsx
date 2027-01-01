import type { Metadata } from "next";
import CountdownClient from "./CountdownClient";
import { API_URL, Timer } from "@/lib/api";
import { ogImage } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

const fallbackMetadata: Metadata = {
  title: "Countdown",
  description:
    "Lihat hitung mundur acara di waktunya, layanan hitung mundur yang segera hadir. Saat ini tersedia uji coba gratis untuk momen pentingmu.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "waktunya",
    title: "Countdown — waktunya",
    description:
      "Lihat hitung mundur acara di waktunya, layanan hitung mundur yang segera hadir. Saat ini tersedia uji coba gratis untuk momen pentingmu.",
    images: [ogImage],
  },
  twitter: {
    card: "summary_large_image",
    title: "Countdown — waktunya",
    description:
      "Lihat hitung mundur acara di waktunya, layanan hitung mundur yang segera hadir. Saat ini tersedia uji coba gratis untuk momen pentingmu.",
    images: [
      {
        url: ogImage.url,
        alt: ogImage.alt,
        width: ogImage.width,
        height: ogImage.height,
      },
    ],
  },
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const response = await fetch(`${API_URL}/timers/${encodeURIComponent(slug)}`, {
      cache: "no-store",
    });
    if (!response.ok) {
      return fallbackMetadata;
    }
    const timer = (await response.json()) as Timer;
    const description = timer.description || `Hitung mundur menuju ${timer.title}.`;
    const path = `/t/${encodeURIComponent(slug)}`;
    return {
      title: timer.title,
      description,
      alternates: {
        canonical: path,
      },
      openGraph: {
        title: `${timer.title} — waktunya`,
        description,
        type: "website",
        locale: "id_ID",
        siteName: "waktunya",
        url: path,
        images: [ogImage],
      },
      twitter: {
        card: "summary_large_image",
        title: `${timer.title} — waktunya`,
        description,
        images: [
          {
            url: ogImage.url,
            alt: ogImage.alt,
            width: ogImage.width,
            height: ogImage.height,
          },
        ],
      },
    };
  } catch (error) {
    console.error("Countdown metadata could not be loaded:", error);
    return fallbackMetadata;
  }
}

export default async function TimerPage({ params }: Props) {
  const { slug } = await params;
  return <CountdownClient slug={slug} />;
}
