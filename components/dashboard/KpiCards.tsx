import { TriangleAlert, ArrowDownRight, ArrowUpRight, CalendarClock, Minus, Send, TrendingUp, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { Metrics, MoneyMetric } from "@/lib/metrics";
import { formatMoney } from "@/lib/money";

/** `upIsGood` decides the colour; the arrow always shows the real direction. */
function Trend({ current, previous, upIsGood, label }: {
  current: number | null;
  previous: number | null;
  upIsGood: boolean;
  label?: string;
}) {
  if (current === null || previous === null || (previous === 0 && current === 0)) {
    return <span className="inline-flex items-center gap-1 text-xs text-zinc-500"><Minus className="size-3" />No trend yet</span>;
  }
  const delta = current - previous;
  const Icon = delta > 0 ? ArrowUpRight : delta < 0 ? ArrowDownRight : Minus;
  const tone =
    delta === 0
      ? "bg-white/5 text-zinc-400"
      : (delta > 0) === upIsGood
        ? "bg-emerald-500/10 text-emerald-400"
        : "bg-red-500/10 text-red-400";
  const text =
    label ?? (previous === 0 ? "New" : `${Math.abs((delta / previous) * 100).toFixed(0)}%`);
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${tone}`}>
      <Icon className="size-3" aria-label={delta > 0 ? "up" : delta < 0 ? "down" : "unchanged"} />
      {text}
    </span>
  );
}

function Card({ title, icon: Icon, accent, children, caption }: {
  title: string;
  icon: LucideIcon;
  accent: string;
  children: ReactNode;
  caption: string;
}) {
  return (
    <section className="flex flex-col rounded-2xl border border-white/[0.07] bg-gradient-to-b from-white/[0.04] to-transparent p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-medium text-zinc-400">{title}</h2>
        <span className={`grid size-8 place-items-center rounded-lg ${accent}`}><Icon className="size-4" /></span>
      </div>
      <div className="mt-3 flex-1">{children}</div>
      <p className="mt-3 text-xs text-zinc-500">{caption}</p>
    </section>
  );
}

function MoneyValues({ values, upIsGood }: { values: MoneyMetric[]; upIsGood: boolean }) {
  return (
    <ul className="space-y-1.5">
      {values.map((m, index) => (
        <li key={m.currency} className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={`font-semibold tracking-tight tabular-nums ${index === 0 ? "text-2xl" : "text-base text-zinc-400"}`}>
            {formatMoney(m.value, m.currency)}
          </span>
          <Trend current={m.value} previous={m.previous} upIsGood={upIsGood} />
        </li>
      ))}
    </ul>
  );
}

export function KpiCards({ metrics }: { metrics: Metrics }) {
  const { activeNudges: nudges, daysToPay: days } = metrics;
  const emailDelta = nudges.sentThisWeek - nudges.sentLastWeek;
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card title="Total Overdue Amount" icon={TriangleAlert} accent="bg-red-500/10 text-red-400" caption="vs. 30 days ago">
        <MoneyValues values={metrics.overdue} upIsGood={false} />
      </Card>
      <Card title="Total Recovered This Month" icon={TrendingUp} accent="bg-emerald-500/10 text-emerald-400" caption="Late or nudged invoices · vs. same period last month">
        <MoneyValues values={metrics.recovered} upIsGood />
      </Card>
      <Card title="Active Nudges Running" icon={Send} accent="bg-sky-500/10 text-sky-400" caption={`${nudges.sentThisWeek} sent in 7 days · vs. prior 7`}>
        <div className="flex items-center gap-2">
          <span className="text-2xl font-semibold tabular-nums">{nudges.value}</span>
          <Trend
            current={nudges.sentThisWeek}
            previous={nudges.sentLastWeek}
            upIsGood
            label={`${emailDelta > 0 ? "+" : ""}${emailDelta} emails`}
          />
        </div>
      </Card>
      <Card title="Average Days to Pay" icon={CalendarClock} accent="bg-amber-500/10 text-amber-400" caption="Issue to payment, last 90 days · vs. prior 90">
        <div className="flex items-center gap-2">
          <span className="text-2xl font-semibold tabular-nums">
            {days.value === null ? "—" : `${days.value.toFixed(1)} days`}
          </span>
          <Trend
            current={days.value}
            previous={days.previous}
            upIsGood={false}
            label={days.value !== null && days.previous !== null ? `${Math.abs(days.value - days.previous).toFixed(1)}d` : undefined}
          />
        </div>
      </Card>
    </div>
  );
}
