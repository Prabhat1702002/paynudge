"use client";

import { LoaderCircle, RefreshCw, Send, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { daysBetween } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { Invoice, NudgeDraft } from "@/lib/types";
import { api } from "./api";
import { Modal } from "./Modal";

export function NudgePreviewModal({
  invoice,
  senderName,
  replyTo,
  today,
  onClose,
  onSent,
}: {
  invoice: Invoice;
  senderName: string;
  replyTo: string;
  today: string;
  onClose: () => void;
  onSent: (invoice: Invoice, sentAt: string) => void;
}) {
  const [draft, setDraft] = useState<NudgeDraft | null>(null);
  const [generating, setGenerating] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const started = useRef(false);
  const stage = Math.min(invoice.nudge_count + 1, 3);

  const generate = useCallback(async () => {
    setGenerating(true);
    setError("");
    try {
      setDraft(
        await api<NudgeDraft>("/api/generate-nudge", "POST", {
          clientName: invoice.client_name,
          amount: invoice.amount,
          currency: invoice.currency,
          daysOverdue: daysBetween(invoice.due_date, today),
          nudgeCount: invoice.nudge_count,
          senderName,
          invoiceNumber: invoice.invoice_number,
          dueDate: invoice.due_date,
        }),
      );
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setGenerating(false);
    }
  }, [invoice, senderName, today]);

  useEffect(() => {
    // The ref stops React's development double-effect from paying for two drafts.
    if (started.current) return;
    started.current = true;
    void generate();
  }, [generate]);

  async function send() {
    if (!draft) return;
    setSending(true);
    setError("");
    try {
      const result = await api<{ invoice: Invoice; sentAt: string }>("/api/send-nudge", "POST", {
        invoiceId: invoice.id,
        expectedNudgeCount: invoice.nudge_count,
        ...draft,
      });
      onSent(result.invoice, result.sentAt);
    } catch (cause) {
      setError((cause as Error).message);
      setSending(false);
    }
  }

  return (
    <Modal
      title="Review AI nudge"
      description={`Stage ${stage} · ${invoice.invoice_number} · ${formatMoney(invoice.amount, invoice.currency)}`}
      onClose={onClose}
      locked={sending}
    >
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-zinc-500">To</dt>
        <dd className="truncate">{invoice.client_email}</dd>
        <dt className="text-zinc-500">From</dt>
        <dd className="truncate">{senderName} via PayNudge</dd>
        <dt className="text-zinc-500">Replies to</dt>
        <dd className="truncate">{replyTo}</dd>
      </dl>

      {generating ? (
        <div role="status" className="mt-5 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.04] p-4">
          <p className="flex items-center gap-2 text-sm text-emerald-400">
            <Sparkles className="size-4 animate-pulse" /> Writing your reminder…
          </p>
          <div className="mt-4 animate-pulse space-y-2.5">
            {["w-2/3", "w-full", "w-11/12", "w-4/5", "w-1/3"].map((width) => (
              <div key={width} className={`h-3 rounded bg-white/[0.07] ${width}`} />
            ))}
          </div>
        </div>
      ) : (
        draft && (
          <div className="mt-5 space-y-4">
            <label className="label">
              Subject
              <input
                value={draft.subject}
                maxLength={200}
                disabled={sending}
                onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                className="field"
              />
            </label>
            <label className="label">
              Message
              <textarea
                value={draft.body}
                maxLength={5000}
                rows={11}
                disabled={sending}
                onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                className="field resize-y leading-relaxed"
              />
            </label>
          </div>
        )
      )}

      {error && <p role="alert" className="mt-4 text-sm text-red-400">{error}</p>}

      <div className="mt-5 flex flex-wrap justify-between gap-2">
        <button type="button" onClick={generate} disabled={generating || sending} className="btn-secondary">
          <RefreshCw className={`size-4 ${generating ? "animate-spin" : ""}`} />
          {draft ? "Regenerate" : "Try again"}
        </button>
        <div className="flex gap-2">
          <button type="button" onClick={onClose} disabled={sending} className="btn-secondary">Cancel</button>
          <button
            type="button"
            onClick={send}
            disabled={generating || sending || !draft?.subject.trim() || !draft.body.trim()}
            className="btn-primary"
          >
            {sending ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}
            Send email
          </button>
        </div>
      </div>
    </Modal>
  );
}
