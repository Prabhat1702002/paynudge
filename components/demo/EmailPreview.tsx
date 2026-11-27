"use client";

import { Check, Copy, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { copyText } from "@/lib/clipboard";
import type { Email, Tone } from "@/lib/email-templates";

type CopyState = "idle" | "copied" | "failed";

type EmailPreviewProps = {
  email: Email;
  tone: Tone;
  clientName: string;
};

const copyLabels: Record<CopyState, string> = {
  idle: "Copy Email",
  copied: "Copied",
  failed: "Copy failed",
};

const copyIcons = {
  idle: Copy,
  copied: Check,
  failed: TriangleAlert,
} as const;

export default function EmailPreview({ email, tone, clientName }: EmailPreviewProps) {
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const text = `Subject: ${email.subject}\n\n${email.body}`;
  const Icon = copyIcons[copyState];

  useEffect(() => {
    setCopyState("idle");
  }, [text]);

  useEffect(() => {
    if (copyState === "idle") return;
    const timer = window.setTimeout(() => setCopyState("idle"), 2500);
    return () => window.clearTimeout(timer);
  }, [copyState]);

  const handleCopy = async () => {
    setCopyState((await copyText(text)) ? "copied" : "failed");
  };

  return (
    <div
      id="email-preview"
      role="tabpanel"
      aria-labelledby={`tone-tab-${tone}`}
      className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50"
    >
      <div className="border-b border-zinc-800 p-5">
        <p className="truncate text-sm text-zinc-400/80">
          To: <span className="text-zinc-300">{clientName.trim() || "[Client name]"}</span>
        </p>
        <h3 className="mt-2 text-base font-semibold break-words text-white tabular-nums">
          <span className="sr-only">Subject: </span>
          {email.subject}
        </h3>
      </div>

      <div key={tone} className="flex-1 animate-rise p-5">
        <p className="text-sm leading-7 break-words whitespace-pre-line text-zinc-300 tabular-nums sm:min-h-[22rem] lg:min-h-80">
          {email.body}
        </p>
      </div>

      <div className="flex flex-col gap-3 border-t border-zinc-800 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p role="status" className="text-xs text-zinc-400/80">
          {copyState === "failed"
            ? "Your browser blocked copying. Select the text above instead."
            : copyState === "copied"
              ? "Email copied to your clipboard."
              : "Replace [Your name] before you send."}
        </p>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex h-10 min-w-36 items-center justify-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-ink transition hover:bg-emerald-400 active:scale-[0.98]"
        >
          <Icon className="size-4" aria-hidden="true" />
          {copyLabels[copyState]}
        </button>
      </div>
    </div>
  );
}
