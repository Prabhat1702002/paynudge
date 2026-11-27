import { createHash, timingSafeEqual } from "node:crypto";

const digest = (value: string) => createHash("sha256").update(value).digest();

/**
 * Accepts `Authorization: Bearer <CRON_SECRET>` (what Vercel Cron sends) or
 * `x-cron-secret: <CRON_SECRET>`. Fails closed if the secret is unset or weak.
 */
export function isCronAuthorized(headers: Headers): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false;
  const bearer = headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  const provided = bearer ?? headers.get("x-cron-secret");
  return !!provided && timingSafeEqual(digest(provided), digest(secret));
}
