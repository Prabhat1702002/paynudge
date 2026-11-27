"use client";

import { LogOut, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { computeMetrics } from "@/lib/metrics";
import type { Invoice } from "@/lib/types";
import { AddInvoiceModal } from "./AddInvoiceModal";
import { api } from "./api";
import { InvoicesTable } from "./InvoicesTable";
import { KpiCards } from "./KpiCards";
import { Modal } from "./Modal";
import { NudgePreviewModal } from "./NudgePreviewModal";

interface Toast {
  message: string;
  error?: boolean;
  undo?: () => void;
}

export function DashboardClient({
  user,
  initialInvoices,
  initialSentAt,
  today,
  timeZone,
  maxAutoNudges,
}: {
  user: { name: string; email: string };
  initialInvoices: Invoice[];
  initialSentAt: string[];
  today: string;
  timeZone: string;
  maxAutoNudges: number;
}) {
  const router = useRouter();
  const [invoices, setInvoices] = useState(initialInvoices);
  const [sentAt, setSentAt] = useState(initialSentAt);
  const [adding, setAdding] = useState(false);
  const [nudging, setNudging] = useState<Invoice | null>(null);
  const [deleting, setDeleting] = useState<Invoice | null>(null);
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set());
  const [toast, setToast] = useState<Toast | null>(null);

  // Pick up fresh server data after router.refresh().
  useEffect(() => setInvoices(initialInvoices), [initialInvoices]);
  useEffect(() => setSentAt(initialSentAt), [initialSentAt]);

  // The cron may have changed things while this tab was in the background.
  useEffect(() => {
    const refresh = () => document.visibilityState === "visible" && router.refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [router]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const replace = useCallback(
    (next: Invoice) => setInvoices((list) => list.map((i) => (i.id === next.id ? next : i))),
    [],
  );

  const setBusy = (id: string, busy: boolean) =>
    setBusyIds((ids) => {
      const next = new Set(ids);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });

  async function setPaid(invoice: Invoice, paid: boolean) {
    setBusy(invoice.id, true);
    // Optimistic: the row turns green and the KPIs update immediately.
    replace({
      ...invoice,
      status: paid ? "paid" : invoice.due_date < today ? "overdue" : "pending",
      paid_at: paid ? new Date().toISOString() : null,
    });
    try {
      const result = await api<{ invoice: Invoice }>(`/api/invoices/${invoice.id}`, "PATCH", { paid });
      replace(result.invoice);
      setToast(
        paid
          ? {
              message: `${invoice.invoice_number} marked as paid. Reminders stopped.`,
              undo: () => void setPaid(result.invoice, false),
            }
          : { message: `${invoice.invoice_number} reopened.` },
      );
    } catch (cause) {
      replace(invoice);
      setToast({ message: (cause as Error).message, error: true });
    } finally {
      setBusy(invoice.id, false);
    }
  }

  async function confirmDelete(invoice: Invoice) {
    setDeleting(null);
    setBusy(invoice.id, true);
    try {
      await api(`/api/invoices/${invoice.id}`, "DELETE");
      setInvoices((list) => list.filter((i) => i.id !== invoice.id));
      setToast({ message: `${invoice.invoice_number} deleted.` });
    } catch (cause) {
      setToast({ message: (cause as Error).message, error: true });
    } finally {
      setBusy(invoice.id, false);
    }
  }

  async function signOut() {
    try {
      await api("/auth/signout", "POST");
      router.replace("/login");
      router.refresh();
    } catch (cause) {
      setToast({ message: (cause as Error).message, error: true });
    }
  }

  const metrics = computeMetrics(invoices, sentAt, { today, timeZone, maxAutoNudges });

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-white/[0.06] bg-[#09090b]/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <div className="flex min-w-0 items-center gap-3">
            <div className="hidden min-w-0 text-right sm:block">
              <p className="truncate text-xs font-medium text-zinc-200">{user.name}</p>
              <p className="truncate text-xs text-zinc-500">{user.email}</p>
            </div>
            <button type="button" onClick={signOut} className="btn-secondary !px-2.5" aria-label="Sign out">
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
            <p className="mt-1 text-sm text-zinc-500">
              Overdue invoices are nudged automatically, up to {maxAutoNudges} times.
            </p>
          </div>
          <button type="button" onClick={() => setAdding(true)} className="btn-primary">
            <Plus className="size-4" strokeWidth={2.5} /> Add New Invoice
          </button>
        </div>

        <KpiCards metrics={metrics} />

        <InvoicesTable
          invoices={invoices}
          today={today}
          timeZone={timeZone}
          maxAutoNudges={maxAutoNudges}
          busyIds={busyIds}
          onAdd={() => setAdding(true)}
          onNudge={setNudging}
          onSetPaid={setPaid}
          onDelete={setDeleting}
        />
      </main>

      {adding && (
        <AddInvoiceModal
          onClose={() => setAdding(false)}
          onCreated={(invoice) => {
            setInvoices((list) => [invoice, ...list]);
            setAdding(false);
            setToast({ message: `${invoice.invoice_number} added.` });
          }}
        />
      )}

      {nudging && (
        <NudgePreviewModal
          invoice={nudging}
          senderName={user.name}
          replyTo={user.email}
          today={today}
          onClose={() => {
            setNudging(null);
            router.refresh();
          }}
          onSent={(invoice, when) => {
            replace(invoice);
            setSentAt((list) => [...list, when]);
            setNudging(null);
            setToast({ message: `Reminder sent to ${invoice.client_email}.` });
          }}
        />
      )}

      {deleting && (
        <Modal title={`Delete ${deleting.invoice_number}?`} description="This cannot be undone. Reminders stop immediately." onClose={() => setDeleting(null)}>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDeleting(null)} className="btn-secondary">Cancel</button>
            <button type="button" onClick={() => confirmDelete(deleting)} className="btn-secondary !border-red-500/40 !bg-red-500/10 !text-red-300">
              Delete invoice
            </button>
          </div>
        </Modal>
      )}

      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-20 flex justify-center sm:justify-end">
        {toast && (
          <div className={`pointer-events-auto flex items-center gap-4 rounded-xl border bg-zinc-900 px-4 py-3 text-sm shadow-xl ${toast.error ? "border-red-500/40 text-red-300" : "border-emerald-500/30 text-zinc-200"}`}>
            {toast.message}
            {toast.undo && (
              <button type="button" className="font-semibold text-emerald-400" onClick={() => { toast.undo!(); setToast(null); }}>
                Undo
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
