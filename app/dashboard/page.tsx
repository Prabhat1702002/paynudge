import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { getSessionUser } from "@/lib/auth";
import { config } from "@/lib/config";
import { addDays, dateInZone } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { INVOICE_COLUMNS, type Invoice } from "@/lib/types";

export const metadata: Metadata = { title: "Dashboard · PayNudge" };
export const dynamic = "force-dynamic";

const PAGE = 1000; // Supabase's default maximum rows per request.

export default async function DashboardPage() {
  const supabase = await createClient();
  const user = await getSessionUser(supabase);
  if (!user) redirect("/login");

  const today = dateInZone(new Date(), config.timeZone);

  async function loadInvoices(): Promise<Invoice[]> {
    const all: Invoice[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabase
        .from("invoices")
        .select(INVOICE_COLUMNS)
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, from + PAGE - 1);
      if (error) throw new Error(error.message);
      all.push(...(data as unknown as Invoice[]));
      if (data.length < PAGE) return all;
    }
  }

  async function loadSentDates(): Promise<string[]> {
    const all: string[] = [];
    const since = `${addDays(today, -15)}T00:00:00Z`;
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabase
        .from("nudge_events")
        .select("sent_at")
        .eq("status", "sent")
        .gte("sent_at", since)
        .order("sent_at")
        .range(from, from + PAGE - 1);
      if (error) throw new Error(error.message);
      all.push(...data.map((row) => row.sent_at as string));
      if (data.length < PAGE) return all;
    }
  }

  const [invoices, sentAt] = await Promise.all([loadInvoices(), loadSentDates()]);

  return (
    <DashboardClient
      user={{ name: user.name, email: user.email }}
      initialInvoices={invoices}
      initialSentAt={sentAt}
      today={today}
      timeZone={config.timeZone}
      maxAutoNudges={config.maxAutoNudges}
    />
  );
}
