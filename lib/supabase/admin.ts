import "server-only";
import { createClient } from "@supabase/supabase-js";
import { requiredEnv } from "@/lib/config";

/** Bypasses RLS. Use only in server code after authorising the caller. */
export function createAdminClient() {
  return createClient(requiredEnv("NEXT_PUBLIC_SUPABASE_URL"), requiredEnv("SUPABASE_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
