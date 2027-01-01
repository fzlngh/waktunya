import type { Metadata } from "next";
import { EmbedCountdown } from "./widget";

export const metadata: Metadata = {
  title: "Embed countdown",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function EmbedPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <EmbedCountdown slug={slug} />;
}
