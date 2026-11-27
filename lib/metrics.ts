import { addDays, dateInZone, daysBetween } from "./dates";
import type { Currency, Invoice } from "./types";

export interface MoneyMetric {
  currency: Currency;
  value: number;
  previous: number;
}

export interface Metrics {
  /** Unpaid and past due today, compared with 30 days ago. */
  overdue: MoneyMetric[];
  /** Late or nudged invoices paid this month, vs the same days last month. */
  recovered: MoneyMetric[];
  /** Unpaid invoices in a reminder sequence; trend is emails sent, 7d vs prior 7d. */
  activeNudges: { value: number; sentThisWeek: number; sentLastWeek: number };
  /** Issue date to payment, over the last 90 days vs the 90 before. */
  daysToPay: { value: number | null; previous: number | null };
}

export interface MetricsContext {
  today: string;
  timeZone: string;
  maxAutoNudges: number;
}

const CURRENCIES: Currency[] = ["USD", "INR"];

export function computeMetrics(
  invoices: Invoice[],
  sentAt: string[],
  { today, timeZone, maxAutoNudges }: MetricsContext,
): Metrics {
  const rows = invoices.map((inv) => ({
    ...inv,
    paidOn: inv.status === "paid" && inv.paid_at ? dateInZone(inv.paid_at, timeZone) : null,
    createdOn: dateInZone(inv.created_at, timeZone),
  }));

  // Show currencies the user actually bills in, most used first.
  const used = CURRENCIES.map((c) => ({ c, n: rows.filter((r) => r.currency === c).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .map((x) => x.c);
  const currencies: Currency[] = used.length ? used : ["USD"];

  const sum = (currency: Currency, keep: (r: (typeof rows)[number]) => boolean) =>
    rows
      .filter((r) => r.currency === currency && keep(r))
      .reduce((cents, r) => cents + Math.round(r.amount * 100), 0) / 100;

  const monthAgo = addDays(today, -30);
  const monthStart = `${today.slice(0, 7)}-01`;
  const lastMonthEnd = addDays(monthStart, -1);
  const lastMonthStart = `${lastMonthEnd.slice(0, 7)}-01`;
  const sameDayLastMonth = `${lastMonthEnd.slice(0, 7)}-${String(
    Math.min(Number(today.slice(8)), Number(lastMonthEnd.slice(8))),
  ).padStart(2, "0")}`;
  // On the last day of a month, compare with the whole of the previous month.
  const lastMonthCutoff = addDays(today, 1).endsWith("-01") ? lastMonthEnd : sameDayLastMonth;

  const isRecovery = (r: (typeof rows)[number]) =>
    r.paidOn !== null && (r.paidOn > r.due_date || r.nudge_count > 0);

  const overdue = currencies.map((currency) => ({
    currency,
    value: sum(currency, (r) => r.status !== "paid" && r.due_date < today),
    previous: sum(
      currency,
      (r) => r.createdOn <= monthAgo && r.due_date < monthAgo && (!r.paidOn || r.paidOn > monthAgo),
    ),
  }));

  const recovered = currencies.map((currency) => ({
    currency,
    value: sum(currency, (r) => isRecovery(r) && r.paidOn! >= monthStart && r.paidOn! <= today),
    previous: sum(
      currency,
      (r) => isRecovery(r) && r.paidOn! >= lastMonthStart && r.paidOn! <= lastMonthCutoff,
    ),
  }));

  const sentDays = sentAt.map((s) => daysBetween(dateInZone(s, timeZone), today));
  const activeNudges = {
    value: rows.filter(
      (r) => r.status !== "paid" && r.due_date < today && r.nudge_count < maxAutoNudges,
    ).length,
    sentThisWeek: sentDays.filter((d) => d >= 0 && d < 7).length,
    sentLastWeek: sentDays.filter((d) => d >= 7 && d < 14).length,
  };

  const averageDays = (from: number, to: number) => {
    const values = rows
      .filter((r) => {
        if (!r.paidOn) return false;
        const age = daysBetween(r.paidOn, today);
        return age >= from && age < to;
      })
      .map((r) => Math.max(0, daysBetween(r.issued_date, r.paidOn!)));
    return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
  };

  return {
    overdue,
    recovered,
    activeNudges,
    daysToPay: { value: averageDays(0, 90), previous: averageDays(90, 180) },
  };
}
