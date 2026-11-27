import { NextResponse } from "next/server";
import { ApiError, readJson, withUser } from "@/lib/api";
import { config } from "@/lib/config";
import { dateInZone } from "@/lib/dates";
import { INVOICE_COLUMNS } from "@/lib/types";
import { parseInvoice } from "@/lib/validation";

export async function POST(request: Request) {
  return withUser(request, async ({ user, supabase }) => {
    const today = dateInZone(new Date(), config.timeZone);
    const invoice = parseInvoice(await readJson(request), today);

    const { data, error } = await supabase
      .from("invoices")
      .insert({
        ...invoice,
        user_id: user.id,
        status: invoice.due_date < today ? "overdue" : "pending",
      })
      .select(INVOICE_COLUMNS)
      .single();

    if (error?.code === "23505") {
      throw new ApiError(409, `Invoice ${invoice.invoice_number} already exists.`);
    }
    if (error) throw new Error(error.message);
    return NextResponse.json({ invoice: data }, { status: 201 });
  });
}
