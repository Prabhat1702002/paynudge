export type Currency = "USD" | "INR";
export type InvoiceStatus = "pending" | "overdue" | "paid";

export interface Invoice {
  id: string;
  user_id: string;
  client_name: string;
  client_email: string;
  invoice_number: string;
  amount: number;
  currency: Currency;
  issued_date: string; // YYYY-MM-DD
  due_date: string; // YYYY-MM-DD
  status: InvoiceStatus;
  paid_at: string | null;
  nudge_count: number;
  last_nudged_at: string | null;
  created_at: string;
}

export interface NudgeDraft {
  subject: string;
  body: string;
}

export const INVOICE_COLUMNS =
  "id,user_id,client_name,client_email,invoice_number,amount,currency,issued_date,due_date,status,paid_at,nudge_count,last_nudged_at,created_at";
