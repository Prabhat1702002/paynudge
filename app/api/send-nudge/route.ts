import { NextResponse } from "next/server";
import { ApiError, readJson, withUser } from "@/lib/api";
import { config, requiredEnv } from "@/lib/config";
import { reconcileStale, sendNudge, type BlockReason } from "@/lib/nudge";
import { formatFrom } from "@/lib/resend";
import { createAdminClient } from "@/lib/supabase/admin";
import { INVOICE_COLUMNS } from "@/lib/types";
import { parseSendRequest } from "@/lib/validation";

export const maxDuration = 60;

const BLOCKED: Record<BlockReason, [number, string]> = {
  not_found: [404, "Invoice not found."],
  paid: [409, "This invoice is already paid, so nothing was sent."],
  in_progress: [409, "An earlier reminder is still being confirmed. Try again in a few minutes."],
  stale_draft: [409, "Another reminder was sent since this draft was written. Close and generate a new one."],
  not_due: [409, "This invoice is not due yet."],
  max_reached: [409, "This reminder sequence is complete."],
  cooldown: [429, "A reminder went out for this invoice within the last hour."],
  daily_limit: [429, "You have reached the daily sending limit."],
};

/** Sends a reviewed draft. The recipient always comes from the database. */
export async function POST(request: Request) {
  return withUser(request, async ({ user, supabase }) => {
    const input = parseSendRequest(await readJson(request));

    // Ownership check under RLS before touching anything with the secret key.
    const { data: owned } = await supabase
      .from("invoices").select("id").eq("id", input.invoiceId).maybeSingle();
    if (!owned) throw new ApiError(404, "Invoice not found.");

    const admin = createAdminClient();
    await reconcileStale(admin, input.invoiceId);

    const result = await sendNudge(admin, {
      invoiceId: input.invoiceId,
      userId: user.id,
      source: "manual",
      from: formatFrom(user.name, requiredEnv("RESEND_FROM_EMAIL")),
      replyTo: user.email,
      subject: input.subject,
      body: input.body,
      minGapSeconds: config.manualCooldownSeconds,
      dailyLimit: config.nudgeDailyLimit,
      expectedCount: input.expectedNudgeCount,
    });

    if (result.status === "blocked") throw new ApiError(...BLOCKED[result.reason]);
    if (result.status === "failed") {
      console.error(result.error);
      throw new ApiError(502, "The email provider rejected this reminder. Check the client's address and try again.");
    }
    if (result.status === "unconfirmed") {
      console.error(result.error);
      throw new ApiError(502, "Delivery could not be confirmed. It will be rechecked automatically, without sending twice.");
    }

    const { data: invoice, error } = await supabase
      .from("invoices").select(INVOICE_COLUMNS).eq("id", input.invoiceId).single();
    if (error) throw new Error(error.message);
    return NextResponse.json({ invoice, sentAt: new Date().toISOString() });
  });
}
