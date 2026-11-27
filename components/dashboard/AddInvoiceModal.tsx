"use client";

import { LoaderCircle } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { Invoice } from "@/lib/types";
import { api } from "./api";
import { Modal } from "./Modal";

export function AddInvoiceModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (invoice: Invoice) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const values = Object.fromEntries(new FormData(event.currentTarget));
      const { invoice } = await api<{ invoice: Invoice }>("/api/invoices", "POST", {
        ...values,
        amount: Number(values.amount),
      });
      onCreated(invoice);
    } catch (cause) {
      setError((cause as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal title="Add new invoice" description="PayNudge follows up once it is overdue." onClose={onClose} locked={busy}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <label className="label sm:col-span-2">
          Client name
          <input name="clientName" required maxLength={120} data-autofocus placeholder="Acme Studios" className="field" />
        </label>
        <label className="label sm:col-span-2">
          Client email
          <input name="clientEmail" type="email" required maxLength={254} placeholder="accounts@acme.com" className="field" />
        </label>
        <label className="label sm:col-span-2">
          Invoice #
          <input name="invoiceNumber" required maxLength={60} placeholder="INV-1042" className="field" />
        </label>
        <label className="label">
          Amount
          <input name="amount" type="number" inputMode="decimal" min="0.01" step="0.01" required placeholder="2500.00" className="field tabular-nums" />
        </label>
        <label className="label">
          Currency
          <select name="currency" defaultValue="USD" className="field">
            <option value="USD">USD ($)</option>
            <option value="INR">INR (₹)</option>
          </select>
        </label>
        <label className="label">
          Due date
          <input name="dueDate" type="date" required className="field" />
        </label>
        <label className="label">
          Issue date <span className="text-zinc-500">(optional)</span>
          <input name="issuedDate" type="date" className="field" />
        </label>
        {error && <p role="alert" className="text-sm text-red-400 sm:col-span-2">{error}</p>}
        <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
          <button type="button" onClick={onClose} disabled={busy} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={busy} className="btn-primary">
            {busy && <LoaderCircle className="size-4 animate-spin" />}
            Add invoice
          </button>
        </div>
      </form>
    </Modal>
  );
}
