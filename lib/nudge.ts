import type { SupabaseClient } from "@supabase/supabase-js";
import { sendEmail, type SendOutcome } from "./resend";

export interface NudgeEvent {
  id: string;
  invoice_id: string | null;
  to_email: string;
  from_email: string;
  reply_to: string | null;
  subject: string;
  body: string;
  created_at: string;
}

export type BlockReason =
  | "not_found" | "paid" | "in_progress" | "stale_draft"
  | "not_due" | "max_reached" | "cooldown" | "daily_limit";

export type NudgeResult =
  | { status: "sent" }
  | { status: "blocked"; reason: BlockReason }
  | { status: "failed"; error: string }
  | { status: "unconfirmed"; error: string };

export interface SendNudgeInput {
  invoiceId: string;
  userId: string;
  source: "manual" | "cron";
  from: string;
  replyTo: string | null;
  subject: string;
  body: string;
  minGapSeconds: number;
  dailyLimit: number;
  expectedCount: number;
  maxNudges?: number;
  dueBefore?: string;
}

export type Mailer = (...args: Parameters<typeof sendEmail>) => Promise<SendOutcome>;

/** Calls a Postgres function and throws on error. */
export async function rpc<T>(db: SupabaseClient, fn: string, args: object): Promise<T> {
  const { data, error } = await db.rpc(fn, args);
  if (error) throw new Error(`${fn} failed: ${error.message}`);
  return data as T;
}

function deliver(event: NudgeEvent, mailer: Mailer) {
  return mailer(
    {
      from: event.from_email,
      to: event.to_email,
      replyTo: event.reply_to,
      subject: event.subject,
      text: event.body,
    },
    `nudge/${event.id}`,
  );
}

/** Reserve, send, record. `db` must use the Supabase secret key. */
export async function sendNudge(
  db: SupabaseClient,
  input: SendNudgeInput,
  mailer: Mailer = sendEmail,
): Promise<NudgeResult> {
  const claim = await rpc<{ ok: boolean; reason?: BlockReason; event?: NudgeEvent }>(db, "begin_nudge", {
    p_invoice_id: input.invoiceId,
    p_user_id: input.userId,
    p_source: input.source,
    p_from: input.from,
    p_reply_to: input.replyTo,
    p_subject: input.subject,
    p_body: input.body,
    p_min_gap_seconds: input.minGapSeconds,
    p_daily_limit: input.dailyLimit,
    p_expected_count: input.expectedCount,
    p_max_nudges: input.maxNudges ?? null,
    p_due_before: input.dueBefore ?? null,
  });
  if (!claim.ok) return { status: "blocked", reason: claim.reason! };

  const event = claim.event!;
  const result = await deliver(event, mailer);

  if (result.outcome === "sent") {
    await rpc(db, "complete_nudge", { p_event_id: event.id, p_message_id: result.id });
    return { status: "sent" };
  }
  if (result.outcome === "rejected") {
    await rpc(db, "close_nudge", { p_event_id: event.id, p_status: "failed", p_error: result.error });
    return { status: "failed", error: result.error };
  }
  // Left as "sending"; reconcileStale() finishes it without risking a duplicate.
  return { status: "unconfirmed", error: result.error };
}

const STALE_AFTER_SECONDS = 120;
// Resend remembers idempotency keys for 24h; stop retrying safely before that.
const RETRY_WINDOW_MS = 23 * 3600 * 1000;

/** Resolves sends interrupted by a crash or timeout. Returns how many were delivered. */
export async function reconcileStale(
  db: SupabaseClient,
  invoiceId?: string,
  mailer: Mailer = sendEmail,
): Promise<number> {
  const stale = await rpc<(NudgeEvent & { invoice_status: string | null })[]>(db, "stale_nudges", {
    p_older_than_seconds: STALE_AFTER_SECONDS,
    p_invoice_id: invoiceId ?? null,
  });

  let delivered = 0;
  for (const event of stale ?? []) {
    const close = (status: "failed" | "cancelled", error: string) =>
      rpc(db, "close_nudge", { p_event_id: event.id, p_status: status, p_error: error });

    if (!event.invoice_status || event.invoice_status === "paid") {
      await close("cancelled", "Invoice paid or deleted before delivery was confirmed.");
    } else if (Date.now() - Date.parse(event.created_at) > RETRY_WINDOW_MS) {
      // Too old to retry safely: count it, so the client is never emailed twice.
      await rpc(db, "complete_nudge", { p_event_id: event.id, p_message_id: null, p_status: "unconfirmed" });
    } else {
      const result = await deliver(event, mailer);
      if (result.outcome === "sent") {
        await rpc(db, "complete_nudge", { p_event_id: event.id, p_message_id: result.id });
        delivered++;
      } else if (result.outcome === "rejected" && [400, 422].includes(result.status)) {
        await close("failed", result.error);
      }
    }
  }
  return delivered;
}
