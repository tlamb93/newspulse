import { NextResponse } from "next/server";
import { getFeed } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const feed = await getFeed();
  return NextResponse.json(feed, {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
  });
}
