import { NextResponse } from "next/server";
import { displayName } from "@/lib/auth";
import { isCronAuthorized } from "@/lib/cron-auth";
import { processNudges } from "@/lib/process-nudges";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

async function run(request: Request) {
  if (!isCronAuthorized(request.headers)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const db = createAdminClient();
    const summary = await processNudges({
      db,
      async getSender(userId) {
        const { data, error } = await db.auth.admin.getUserById(userId);
        if (error) throw new Error(`Could not load sender: ${error.message}`);
        const user = data.user;
        if (!user?.email || !user.email_confirmed_at) return null;
        return { email: user.email, name: displayName(user.user_metadata?.full_name, user.email) };
      },
    });
    console.log("[cron] summary", JSON.stringify(summary));
    // A run where everything failed should show up as an error in Vercel logs.
    const status = summary.failed > 0 && summary.sent === 0 ? 500 : 200;
    return NextResponse.json(summary, { status });
  } catch (error) {
    console.error("[cron] run failed", error);
    return NextResponse.json({ error: "Cron run failed" }, { status: 500 });
  }
}

// Vercel Cron calls GET; POST is for manual or external schedulers.
export const GET = run;
export const POST = run;
