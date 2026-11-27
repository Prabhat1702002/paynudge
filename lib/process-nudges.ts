import type { SupabaseClient } from "@supabase/supabase-js";
import { generateNudge } from "./anthropic";
import { config, requiredEnv } from "./config";
import { dateInZone, daysBetween } from "./dates";
import { reconcileStale, rpc, sendNudge, type Mailer } from "./nudge";
import { formatFrom, sendEmail } from "./resend";
import type { Invoice } from "./types";

export interface Sender {
  name: string;
  email: string;
}

export interface CronDeps {
  db: SupabaseClient;
  /** Returns null for users who may not send (missing or unconfirmed email). */
  getSender: (userId: string) => Promise<Sender | null>;
  generate?: typeof generateNudge;
  mailer?: Mailer;
}

const BATCH_SIZE = 200;
const CONCURRENCY = 3;
/** Stop starting new work after this, leaving headroom under maxDuration (300s). */
const START_WINDOW_MS = 180_000;

export async function processNudges({
  db,
  getSender,
  generate = generateNudge,
  mailer = sendEmail,
}: CronDeps) {
  const startedAt = Date.now();
  const today = dateInZone(new Date(), config.timeZone);
  const fromAddress = requiredEnv("RESEND_FROM_EMAIL");

  await rpc(db, "refresh_overdue", { p_today: today });
  const recovered = await reconcileStale(db, undefined, mailer);

  const queue = await rpc<Invoice[]>(db, "cron_candidates", {
    p_today: today,
    p_cutoff: new Date(Date.now() - config.cronGapSeconds * 1000).toISOString(),
    p_max_nudges: config.maxAutoNudges,
    p_limit: BATCH_SIZE,
  });

  const summary = {
    date: today,
    candidates: queue.length,
    sent: 0,
    skipped: 0,
    failed: 0,
    deferred: 0,
    reconciled: recovered,
    errors: [] as { invoiceId: string; error: string }[],
  };
  const senders = new Map<string, Promise<Sender | null>>();
  let next = 0;

  const fail = (invoiceId: string, error: string) => {
    summary.failed++;
    console.error(`[cron] invoice ${invoiceId}: ${error}`);
    if (summary.errors.length < 20) summary.errors.push({ invoiceId, error });
  };

  async function handle(invoice: Invoice) {
    await rpc(db, "touch_attempt", { p_invoice_id: invoice.id });
    if (!senders.has(invoice.user_id)) senders.set(invoice.user_id, getSender(invoice.user_id));
    const sender = await senders.get(invoice.user_id)!;
    if (!sender) {
      summary.skipped++;
      return;
    }

    const draft = await generate({
      clientName: invoice.client_name,
      amount: Number(invoice.amount),
      currency: invoice.currency,
      daysOverdue: daysBetween(invoice.due_date, today),
      nudgeCount: invoice.nudge_count,
      senderName: sender.name,
      invoiceNumber: invoice.invoice_number,
      dueDate: invoice.due_date,
    });

    // begin_nudge re-checks everything, so "paid" during generation is honoured.
    const result = await sendNudge(
      db,
      {
        invoiceId: invoice.id,
        userId: invoice.user_id,
        source: "cron",
        from: formatFrom(sender.name, fromAddress),
        replyTo: sender.email,
        ...draft,
        minGapSeconds: config.cronGapSeconds,
        dailyLimit: config.nudgeDailyLimit,
        expectedCount: invoice.nudge_count,
        maxNudges: config.maxAutoNudges,
        dueBefore: today,
      },
      mailer,
    );

    if (result.status === "sent") summary.sent++;
    else if (result.status === "blocked") summary.skipped++;
    else fail(invoice.id, result.error);
  }

  async function worker() {
    while (next < queue.length && Date.now() - startedAt < START_WINDOW_MS) {
      const invoice = queue[next++];
      try {
        await handle(invoice);
      } catch (error) {
        fail(invoice.id, (error as Error).message);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  summary.deferred = queue.length - next;
  return summary;
}
