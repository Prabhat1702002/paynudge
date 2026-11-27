"use client";

import { CircleCheck, LoaderCircle, Search, Sparkles, Trash2, Undo2 } from "lucide-react";
import { useState } from "react";
import { dateInZone, daysBetween, formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { Invoice, InvoiceStatus } from "@/lib/types";

type Filter = "all" | InvoiceStatus;

export interface TableActions {
  onNudge: (invoice: Invoice) => void;
  onSetPaid: (invoice: Invoice, paid: boolean) => void;
  onDelete: (invoice: Invoice) => void;
}

const COLUMNS =
  "lg:grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1fr)_21rem] lg:items-center lg:gap-4";

/** Derived from the date, so it is right even before the cron updates the row. */
function liveStatus(invoice: Invoice, today: string): InvoiceStatus {
  if (invoice.status === "paid") return "paid";
  return invoice.due_date < today ? "overdue" : "pending";
}

function plural(n: number) {
  return `${n} day${n === 1 ? "" : "s"}`;
}

function DueBadge({ invoice, today, timeZone }: { invoice: Invoice; today: string; timeZone: string }) {
  const late = daysBetween(invoice.due_date, today);
  const [text, tone] =
    invoice.status === "paid"
      ? [
          invoice.paid_at ? `Paid ${formatDate(dateInZone(invoice.paid_at, timeZone))}` : "Paid",
          "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
        ]
      : late > 0
        ? [`${plural(late)} overdue`, "border-red-500/30 bg-red-500/10 text-red-400"]
        : late === 0
          ? ["Due today", "border-amber-500/30 bg-amber-500/10 text-amber-400"]
          : [`Due in ${plural(-late)}`, "border-white/10 bg-white/5 text-zinc-400"];
  return <span className={`inline-block whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium ${tone}`}>{text}</span>;
}

function Stage({ invoice, today, timeZone, maxAutoNudges }: {
  invoice: Invoice;
  today: string;
  timeZone: string;
  maxAutoNudges: number;
}) {
  const count = invoice.nudge_count;
  const stage = Math.min(count, 3);
  const ago = invoice.last_nudged_at
    ? daysBetween(dateInZone(invoice.last_nudged_at, timeZone), today)
    : null;
  const detail =
    invoice.status === "paid"
      ? "Reminders stopped"
      : ago === null
        ? "No emails yet"
        : `${count >= maxAutoNudges ? "Auto complete · " : ""}${ago <= 0 ? "Sent today" : `Sent ${plural(ago)} ago`}`;
  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="flex gap-1" aria-hidden>
          {[1, 2, 3].map((step) => (
            <span
              key={step}
              className={`h-1.5 w-4 rounded-full ${
                step > stage ? "bg-white/10" : invoice.status === "paid" ? "bg-emerald-400" : stage === 3 ? "bg-red-400" : stage === 2 ? "bg-amber-400" : "bg-sky-400"
              }`}
            />
          ))}
        </span>
        <span className="text-xs font-medium text-zinc-300">{stage ? `Stage ${stage}` : "Not started"}</span>
      </div>
      <p className="mt-1 text-xs text-zinc-500">{detail}</p>
    </div>
  );
}

export function InvoicesTable({
  invoices,
  today,
  timeZone,
  maxAutoNudges,
  busyIds,
  onAdd,
  onNudge,
  onSetPaid,
  onDelete,
}: TableActions & {
  invoices: Invoice[];
  today: string;
  timeZone: string;
  maxAutoNudges: number;
  busyIds: ReadonlySet<string>;
  onAdd: () => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(50);

  const count = (f: Filter) =>
    f === "all" ? invoices.length : invoices.filter((i) => liveStatus(i, today) === f).length;
  const needle = query.trim().toLowerCase();
  const rows = invoices.filter(
    (i) =>
      (filter === "all" || liveStatus(i, today) === filter) &&
      (!needle ||
        `${i.client_name} ${i.client_email} ${i.invoice_number}`.toLowerCase().includes(needle)),
  );

  return (
    <section aria-label="Invoices" className="overflow-hidden rounded-2xl border border-white/[0.07] bg-zinc-900/30">
      <div className="flex flex-col gap-3 border-b border-white/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 overflow-x-auto rounded-lg bg-zinc-950 p-1">
          {(["all", "overdue", "pending", "paid"] as const).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium capitalize transition ${
                filter === f ? "bg-white/10 text-zinc-50" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              {f} <span className="tabular-nums text-zinc-500">{count(f)}</span>
            </button>
          ))}
        </div>
        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search client or invoice"
            aria-label="Search invoices"
            className="field !mt-0 !pl-9"
          />
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="px-4 py-16 text-center">
          <p className="text-sm font-medium text-zinc-300">
            {invoices.length ? "No invoices match this view" : "No invoices yet"}
          </p>
          <p className="mt-1 text-sm text-zinc-500">
            {invoices.length ? "Try another filter or search." : "Add your first invoice to start chasing it."}
          </p>
          {!invoices.length && (
            <button type="button" onClick={onAdd} className="btn-primary mt-5">Add New Invoice</button>
          )}
        </div>
      ) : (
        <>
          <div aria-hidden className={`hidden border-b border-white/[0.06] px-5 py-2.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500 ${COLUMNS}`}>
            <span>Client</span>
            <span>Amount</span>
            <span>Due date</span>
            <span>Nudge stage</span>
            <span className="text-right">Actions</span>
          </div>
          <ul className="divide-y divide-white/[0.05]">
            {rows.slice(0, limit).map((invoice) => {
              const paid = invoice.status === "paid";
              const busy = busyIds.has(invoice.id);
              return (
                <li
                  key={invoice.id}
                  className={`relative space-y-3 border-l-2 px-4 py-4 transition-colors duration-500 lg:space-y-0 lg:px-5 ${COLUMNS} ${
                    paid ? "border-l-emerald-500 bg-emerald-500/[0.09]" : "border-l-transparent hover:bg-white/[0.02]"
                  }`}
                >
                  <div className="min-w-0 pr-8 lg:pr-0">
                    <p className={`truncate text-sm font-medium ${paid ? "text-emerald-200" : "text-zinc-100"}`}>{invoice.client_name}</p>
                    <p className="truncate text-xs text-zinc-500" title={invoice.client_email}>
                      {invoice.invoice_number} · {invoice.client_email}
                    </p>
                  </div>
                  <p className={`text-sm font-semibold tabular-nums ${paid ? "text-emerald-300" : "text-zinc-100"}`}>
                    {formatMoney(invoice.amount, invoice.currency)}
                  </p>
                  <div className="space-y-1">
                    <p className="text-sm text-zinc-300">{formatDate(invoice.due_date)}</p>
                    <DueBadge invoice={invoice} today={today} timeZone={timeZone} />
                  </div>
                  <Stage invoice={invoice} today={today} timeZone={timeZone} maxAutoNudges={maxAutoNudges} />
                  <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap lg:justify-end">
                    {paid ? (
                      <>
                        <span className="inline-flex items-center gap-1.5 px-2 text-xs font-medium text-emerald-400">
                          <CircleCheck className="size-4" /> Paid
                        </span>
                        <button type="button" disabled={busy} onClick={() => onSetPaid(invoice, false)} className="btn-secondary !py-1.5 !text-xs">
                          <Undo2 className="size-3.5" /> Reopen
                        </button>
                      </>
                    ) : (
                      <>
                        <button type="button" disabled={busy} onClick={() => onNudge(invoice)} className="btn-secondary whitespace-nowrap !border-emerald-500/30 !py-1.5 !text-xs !text-emerald-300">
                          <Sparkles className="size-3.5" /> Send AI Nudge Now
                        </button>
                        <button type="button" disabled={busy} onClick={() => onSetPaid(invoice, true)} className="btn-secondary whitespace-nowrap !py-1.5 !text-xs">
                          {busy ? <LoaderCircle className="size-3.5 animate-spin" /> : <CircleCheck className="size-3.5" />}
                          Mark as Paid
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onDelete(invoice)}
                      aria-label={`Delete invoice ${invoice.invoice_number}`}
                      className="absolute right-3 top-1 rounded-md p-1.5 text-zinc-500 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-40 lg:static"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          {rows.length > limit && (
            <div className="border-t border-white/[0.06] p-3 text-center">
              <button type="button" onClick={() => setLimit(limit + 50)} className="btn-secondary">
                Show more ({rows.length - limit} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
