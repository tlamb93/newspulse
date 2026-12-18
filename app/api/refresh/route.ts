import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { runRefresh } from "@/lib/refresh";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // seconds; LLM synthesis of ~30 clusters runs in parallel

/** Cron / scripted refresh. Vercel Cron sends `Authorization: Bearer $CRON_SECRET`. */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  const authorized = !secret || auth === `Bearer ${secret}`;
  if (!authorized) {
    return NextResponse.json({ ok: false, reason: "Unauthorized" }, { status: 401 });
  }
  return handle(Boolean(secret)); // force only when the caller proved it is the cron
}

/** "Refresh Feed" button. Public, rate-limited by REFRESH_COOLDOWN_MINUTES. */
export async function POST() {
  if (process.env.PUBLIC_REFRESH === "false") {
    return NextResponse.json({ ok: false, reason: "Manual refresh is disabled on this deployment." }, { status: 403 });
  }
  return handle(false);
}

async function handle(force: boolean) {
  try {
    const result = await runRefresh({ force });
    if (!result.skipped) {
      revalidatePath("/");
      revalidatePath("/story/[id]", "page");
    }
    return NextResponse.json(result);
  } catch (err) {
    console.error("[refresh] failed", err);
    return NextResponse.json(
      { ok: false, reason: err instanceof Error ? err.message : "Refresh failed", generatedAt: new Date().toISOString() },
      { status: 500 },
    );
  }
}
