import { NewsPulseApp } from "@/components/NewsPulseApp";
import { getBriefing, getFeed } from "@/lib/store";

export default async function Home() {
  const [feed, briefing] = await Promise.all([getFeed(), getBriefing()]);
  return <NewsPulseApp feed={feed} briefing={briefing} />;
}
