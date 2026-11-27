import type { SupabaseClient } from "@supabase/supabase-js";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
}

export function displayName(fullName: unknown, email: string): string {
  const name = typeof fullName === "string" ? fullName.trim() : "";
  return (name || email.split("@")[0] || "Your supplier").slice(0, 80);
}

/** Verified user from the session token, or null. */
export async function getSessionUser(supabase: SupabaseClient): Promise<SessionUser | null> {
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub || !claims.email) return null;
  return {
    id: claims.sub,
    email: claims.email,
    name: displayName(claims.user_metadata?.full_name, claims.email),
  };
}
