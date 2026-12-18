import { NewsPulseApp } from "@/components/NewsPulseApp";
import { getFeed } from "@/lib/store";
import type { Section } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const [feed, params] = await Promise.all([getFeed(), searchParams]);
  const tab: Section = params.tab === "us" || params.tab === "sports" ? params.tab : "world";
  return <NewsPulseApp feed={feed} initialTab={tab} />;
}
