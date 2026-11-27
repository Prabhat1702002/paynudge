import { NextResponse } from "next/server";
import { withUser } from "@/lib/api";

export async function POST(request: Request) {
  return withUser(request, async ({ supabase }) => {
    await supabase.auth.signOut({ scope: "local" });
    return NextResponse.json({ ok: true });
  });
}
