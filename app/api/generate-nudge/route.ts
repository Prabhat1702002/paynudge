import { NextResponse } from "next/server";
import { GenerationError, generateNudge } from "@/lib/anthropic";
import { ApiError, readJson, withUser } from "@/lib/api";
import { config } from "@/lib/config";
import { dateInZone } from "@/lib/dates";
import { rpc } from "@/lib/nudge";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseNudgeRequest } from "@/lib/validation";

export const maxDuration = 100;

/**
 * POST { clientName, amount, currency, daysOverdue, nudgeCount, senderName,
 *        invoiceNumber?, dueDate? }  ->  { subject, body }
 */
export async function POST(request: Request) {
  return withUser(request, async ({ user }) => {
    const input = parseNudgeRequest(await readJson(request));

    const allowed = await rpc<boolean>(createAdminClient(), "consume_generation", {
      p_user_id: user.id,
      p_day: dateInZone(new Date(), config.timeZone),
      p_limit: config.aiDailyLimit,
    });
    if (!allowed) throw new ApiError(429, "You have reached today's AI draft limit.");

    try {
      return NextResponse.json(await generateNudge(input));
    } catch (error) {
      if (!(error instanceof GenerationError)) throw error;
      console.error(error.message);
      throw new ApiError(502, "The AI draft could not be created. Please try again.");
    }
  });
}
