import { NextResponse } from "next/server";
import { ApiError, readJson, withUser } from "@/lib/api";
import { config } from "@/lib/config";
import { dateInZone } from "@/lib/dates";
import { INVOICE_COLUMNS } from "@/lib/types";
import { uuid } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

/** Body: { "paid": true } stops reminders. { "paid": false } reopens. */
export async function PATCH(request: Request, { params }: Context) {
  return withUser(request, async ({ supabase }) => {
    const id = uuid((await params).id);
    const body = (await readJson(request)) as { paid?: unknown } | null;
    if (typeof body?.paid !== "boolean") throw new ApiError(400, "`paid` must be true or false.");

    let status: "paid" | "pending" | "overdue" = "paid";
    if (!body.paid) {
      const { data } = await supabase.from("invoices").select("due_date").eq("id", id).maybeSingle();
      if (!data) throw new ApiError(404, "Invoice not found.");
      status = data.due_date < dateInZone(new Date(), config.timeZone) ? "overdue" : "pending";
    }

    let query = supabase.from("invoices").update({ status }).eq("id", id);
    // Marking an already-paid invoice again must not move its payment date.
    if (body.paid) query = query.neq("status", "paid");
    const { error: updateError } = await query;
    if (updateError) throw new Error(updateError.message);

    const { data, error } = await supabase
      .from("invoices")
      .select(INVOICE_COLUMNS)
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new ApiError(404, "Invoice not found.");
    return NextResponse.json({ invoice: data });
  });
}

export async function DELETE(request: Request, { params }: Context) {
  return withUser(request, async ({ supabase }) => {
    const id = uuid((await params).id);
    const { data, error } = await supabase.from("invoices").delete().eq("id", id).select("id");
    if (error) throw new Error(error.message);
    if (!data?.length) throw new ApiError(404, "Invoice not found.");
    return NextResponse.json({ ok: true });
  });
}
