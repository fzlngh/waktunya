import { EmbedCountdown } from "./widget";

export default async function EmbedPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <EmbedCountdown slug={slug} />;
}
