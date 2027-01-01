import type { Metadata } from "next";
import CountdownClient from "./CountdownClient";
import { API_URL, Timer } from "@/lib/api";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const response = await fetch(`${API_URL}/timers/${encodeURIComponent(slug)}`, {
      cache: "no-store",
    });
    if (!response.ok) {
      return { title: "Countdown | waktunya.bikinevent.site" };
    }
    const timer = (await response.json()) as Timer;
    const description = timer.description || `Hitung mundur menuju ${timer.title}.`;
    return {
      title: `${timer.title} | waktunya.bikinevent.site`,
      description,
      openGraph: {
        title: timer.title,
        description,
        type: "website",
        locale: "id_ID",
        url: `/t/${encodeURIComponent(slug)}`,
      },
      twitter: { card: "summary", title: timer.title, description },
    };
  } catch (error) {
    console.error("Countdown metadata could not be loaded:", error);
    return { title: "Countdown | waktunya.bikinevent.site" };
  }
}

export default async function TimerPage({ params }: Props) {
  const { slug } = await params;
  return <CountdownClient slug={slug} />;
}
