import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { NewsFullSummary } from "@/components/news/NewsFullSummary";
import { SportsFullSummary } from "@/components/sports/SportsFullSummary";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getFeed } from "@/lib/store";
import type { Story } from "@/lib/types";

// Static export: one page per story in the current feed.
export const dynamicParams = false;

export async function generateStaticParams(): Promise<{ id: string }[]> {
  const feed = await getFeed();
  return [...feed.world, ...feed.us, ...feed.sports].map((s) => ({ id: s.id }));
}

async function findStory(id: string): Promise<Story | undefined> {
  const feed = await getFeed();
  return [...feed.world, ...feed.us, ...feed.sports].find((s) => s.id === id);
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const story = await findStory((await params).id);
  return story ? { title: `${story.headline} · NewsPulse`, description: story.tldr } : { title: "Story not found · NewsPulse" };
}

export default async function StoryPage({ params }: { params: Promise<{ id: string }> }) {
  const story = await findStory((await params).id);
  if (!story) notFound();
  const back = story.section === "world" ? "/" : `/?tab=${story.section}`;
  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      <div className="mb-6 flex items-center justify-between">
        <Link href={back} className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
          <ArrowLeft className="h-4 w-4" /> Back to NewsPulse
        </Link>
        <ThemeToggle />
      </div>
      {story.kind === "news" ? <NewsFullSummary story={story} /> : <SportsFullSummary story={story} />}
    </main>
  );
}
