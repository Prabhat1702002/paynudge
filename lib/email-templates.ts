export type Tone = "gentle" | "firm" | "final";

export type ToneOption = {
  id: Tone;
  label: string;
  fromDay: number;
  toDay: number;
};

export const MIN_DAYS = 1;
export const MAX_DAYS = 30;

export const toneOptions: readonly ToneOption[] = [
  { id: "gentle", label: "1. Gentle Nudge", fromDay: 1, toDay: 7 },
  { id: "firm", label: "2. Firm Follow-up", fromDay: 8, toDay: 18 },
  { id: "final", label: "3. Final Notice", fromDay: 19, toDay: MAX_DAYS },
];

export function suggestedTone(daysOverdue: number): ToneOption {
  return toneOptions.find((option) => daysOverdue <= option.toDay) ?? toneOptions[toneOptions.length - 1];
}

export function pluralizeDays(days: number): string {
  return `${days} ${days === 1 ? "day" : "days"}`;
}

export function formatAmount(raw: string): string {
  const value = raw.trim();
  if (!value) return "[amount]";

  const bare = value.replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(bare)) return value;

  const hasDecimals = bare.includes(".");
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: hasDecimals ? 2 : 0,
  }).format(Number(bare));
}

export type EmailInput = {
  clientName: string;
  amount: string;
  daysOverdue: number;
  tone: Tone;
};

export type Email = {
  subject: string;
  body: string;
};

type Context = {
  client: string;
  amount: string;
  overdue: string;
};

const templates: Record<Tone, (context: Context) => Email> = {
  gentle: ({ client, amount, overdue }) => ({
    subject: `Quick reminder: ${amount} invoice for ${client}`,
    body: [
      `Hi ${client} team,`,
      `I hope your week is going well. I wanted to send a friendly reminder that the invoice for ${amount} is now ${overdue} past its due date.`,
      `These things slip through easily, so no worries if it's already on the way. If not, could you arrange payment when you get a moment?`,
      `If you need another copy of the invoice or have any questions, just reply here and I'll sort it out.`,
      `Thanks so much,\n[Your name]`,
    ].join("\n\n"),
  }),
  firm: ({ client, amount, overdue }) => ({
    subject: `Follow-up: ${amount} invoice is ${overdue} overdue`,
    body: [
      `Hi ${client} team,`,
      `I'm following up on the invoice for ${amount}, which is now ${overdue} overdue. I haven't yet received payment or an update.`,
      `Please arrange payment within the next 5 business days, or reply with the date I can expect it.`,
      `If something on the invoice is holding it up, let me know today so we can resolve it quickly.`,
      `Thank you,\n[Your name]`,
    ].join("\n\n"),
  }),
  final: ({ client, amount, overdue }) => ({
    subject: `Final notice: ${amount} payment required from ${client}`,
    body: [
      `Dear ${client} team,`,
      `This is a final notice regarding the outstanding invoice for ${amount}, now ${overdue} past due.`,
      `Please settle the full balance within 7 days of this email. If payment or a written payment plan is not received by then, I may pause ongoing work and pursue further options to recover the amount owed.`,
      `If you have already paid, please reply with the payment date and reference so I can close this out.`,
      `Regards,\n[Your name]`,
    ].join("\n\n"),
  }),
};

export function generateEmail({ clientName, amount, daysOverdue, tone }: EmailInput): Email {
  return templates[tone]({
    client: clientName.trim() || "[Client name]",
    amount: formatAmount(amount),
    overdue: pluralizeDays(daysOverdue),
  });
}
