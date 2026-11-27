import { NextResponse } from "next/server";
import { getSessionUser, type SessionUser } from "./auth";
import { createClient } from "./supabase/server";
import { ValidationError } from "./validation";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Blocks cross-site requests that would ride on the session cookie. */
function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) {
    throw new ApiError(403, "Cross-origin request rejected.");
  }
}

export async function readJson(request: Request): Promise<unknown> {
  const raw = await request.text();
  if (raw.length > 20_000) throw new ApiError(413, "Request is too large.");
  try {
    return JSON.parse(raw);
  } catch {
    throw new ApiError(400, "Request body must be valid JSON.");
  }
}

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Wraps a handler with auth, origin checks and consistent error responses. */
export async function withUser(
  request: Request,
  handler: (ctx: { user: SessionUser; supabase: Supabase }) => Promise<Response>,
): Promise<Response> {
  try {
    assertSameOrigin(request);
    const supabase = await createClient();
    const user = await getSessionUser(supabase);
    if (!user) throw new ApiError(401, "Please sign in again.");
    return await handler({ user, supabase });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof ValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error(error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
