"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

/** Native <dialog>: focus trapping and Escape handling come from the browser. */
export function Modal({
  title,
  description,
  onClose,
  locked = false,
  children,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  locked?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    dialog?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!locked) onClose();
      }}
      onClose={() => {
        // Browsers can force-close on a repeated Escape; keep state in step.
        const dialog = ref.current;
        if (!dialog || dialog.open) return;
        if (locked) dialog.showModal();
        else onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-[#0f0f12] p-0 text-zinc-100 shadow-2xl shadow-black/60"
    >
      <div className="flex items-start justify-between gap-4 border-b border-white/[0.06] px-6 py-4">
        <div>
          <h2 id={titleId} className="text-base font-semibold tracking-tight">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-zinc-500">{description}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={locked}
          aria-label="Close"
          className="rounded-md p-1 text-zinc-500 hover:bg-white/5 hover:text-zinc-200 disabled:opacity-40"
        >
          <X className="size-4" />
        </button>
      </div>
      <div className="px-6 py-5">{children}</div>
    </dialog>
  );
}
