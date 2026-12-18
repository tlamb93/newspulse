import { NewsPulseApp } from "@/components/NewsPulseApp";
import { getFeed } from "@/lib/store";

export default async function Home() {
  const feed = await getFeed();
  return <NewsPulseApp feed={feed} />;
}
