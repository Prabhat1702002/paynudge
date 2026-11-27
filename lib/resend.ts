export interface Email {
  from: string;
  to: string;
  replyTo?: string | null;
  subject: string;
  text: string;
}

export type SendOutcome =
  | { outcome: "sent"; id: string }
  /** Resend definitely did not accept the email. */
  | { outcome: "rejected"; status: number; error: string }
  /** It may or may not have gone out. Only retry with the same key and payload. */
  | { outcome: "unknown"; error: string };

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}

export function textToHtml(text: string): string {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 16px">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  return `<div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#18181b;max-width:560px">${paragraphs}</div>`;
}

/** Builds `"Name via PayNudge" <address>` with header-unsafe characters removed. */
export function formatFrom(senderName: string, address: string): string {
  const name = senderName.replace(/[^\p{L}\p{M}\p{N} .'&-]/gu, "").trim().slice(0, 60);
  return `"${name ? `${name} via PayNudge` : "PayNudge"}" <${address}>`;
}

export async function sendEmail(
  email: Email,
  idempotencyKey: string,
  fetchImpl: typeof fetch = fetch,
  pauseMs = 1000,
): Promise<SendOutcome> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { outcome: "rejected", status: 401, error: "RESEND_API_KEY is not configured." };

  const body = JSON.stringify({
    from: email.from,
    to: [email.to],
    ...(email.replyTo ? { reply_to: email.replyTo } : {}),
    subject: email.subject,
    text: email.text,
    html: textToHtml(email.text),
  });

  let ambiguous = false;
  let status = 0;
  let error = "";

  for (let attempt = 1; attempt <= 3; attempt++) {
    if (attempt > 1) await new Promise((resolve) => setTimeout(resolve, pauseMs * (attempt - 1)));
    try {
      const response = await fetchImpl("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          authorization: `Bearer ${apiKey}`,
          "content-type": "application/json",
          "idempotency-key": idempotencyKey,
        },
        body,
        signal: AbortSignal.timeout(10_000),
      });
      const data = (await response.json().catch(() => ({}))) as { id?: string; message?: string };
      if (response.ok && data.id) return { outcome: "sent", id: data.id };

      status = response.status;
      error = data.message ?? `Resend returned ${response.status}`;
      // 409 means this key is already in use, so an earlier attempt may have sent.
      if (response.ok || status >= 500 || status === 409) ambiguous = true;
      else if (status !== 429) break;
    } catch (cause) {
      ambiguous = true;
      error = (cause as Error).message;
    }
  }

  return ambiguous ? { outcome: "unknown", error } : { outcome: "rejected", status, error };
}
