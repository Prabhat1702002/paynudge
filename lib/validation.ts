import { isValidDate } from "./dates";
import type { Currency, NudgeDraft } from "./types";

export class ValidationError extends Error {}

const EMAIL = /^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ValidationError("Request body must be a JSON object.");
  }
  return value as Record<string, unknown>;
}

function text(value: unknown, label: string, max: number): string {
  if (typeof value !== "string") throw new ValidationError(`${label} is required.`);
  const clean = value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim();
  if (!clean) throw new ValidationError(`${label} is required.`);
  if (clean.length > max) throw new ValidationError(`${label} must be ${max} characters or fewer.`);
  return clean;
}

function integer(value: unknown, label: string, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    throw new ValidationError(`${label} must be a whole number from ${min} to ${max}.`);
  }
  return value;
}

function money(value: unknown): number {
  const n = typeof value === "string" && value.trim() ? Number(value) : value;
  if (typeof n !== "number" || !Number.isFinite(n) || n <= 0 || n > 999_999_999_999) {
    throw new ValidationError("Amount must be a number greater than 0.");
  }
  if (Math.abs(n * 100 - Math.round(n * 100)) > 1e-6) {
    throw new ValidationError("Amount can have at most 2 decimal places.");
  }
  return Math.round(n * 100) / 100;
}

function currency(value: unknown): Currency {
  if (value !== "USD" && value !== "INR") throw new ValidationError("Currency must be USD or INR.");
  return value;
}

function date(value: unknown, label: string): string {
  if (typeof value !== "string" || !isValidDate(value)) {
    throw new ValidationError(`${label} must be a valid date.`);
  }
  return value;
}

export function uuid(value: unknown): string {
  if (typeof value !== "string" || !UUID.test(value)) throw new ValidationError("Invalid invoice id.");
  return value;
}

export function parseInvoice(input: unknown, today: string) {
  const body = record(input);
  const email = text(body.clientEmail, "Client email", 254).toLowerCase();
  if (!EMAIL.test(email)) throw new ValidationError("Enter a valid client email address.");
  const dueDate = date(body.dueDate, "Due date");
  const issuedDate = body.issuedDate
    ? date(body.issuedDate, "Issue date")
    : dueDate < today ? dueDate : today;
  if (issuedDate > dueDate) throw new ValidationError("Issue date cannot be after the due date.");
  return {
    client_name: text(body.clientName, "Client name", 120),
    client_email: email,
    invoice_number: text(body.invoiceNumber, "Invoice number", 60),
    amount: money(body.amount),
    currency: currency(body.currency),
    issued_date: issuedDate,
    due_date: dueDate,
  };
}

export interface NudgeRequest {
  clientName: string;
  amount: number;
  currency: Currency;
  /** Negative values mean the invoice is due in that many days. */
  daysOverdue: number;
  nudgeCount: number;
  senderName: string;
  invoiceNumber?: string;
  dueDate?: string;
}

export function parseNudgeRequest(input: unknown): NudgeRequest {
  const body = record(input);
  return {
    clientName: text(body.clientName, "Client name", 120),
    amount: money(body.amount),
    currency: currency(body.currency),
    daysOverdue: integer(body.daysOverdue, "daysOverdue", -3650, 36500),
    nudgeCount: integer(body.nudgeCount, "nudgeCount", 0, 1000),
    senderName: text(body.senderName, "Sender name", 80),
    invoiceNumber: body.invoiceNumber ? text(body.invoiceNumber, "Invoice number", 60) : undefined,
    dueDate: body.dueDate ? date(body.dueDate, "Due date") : undefined,
  };
}

export function parseSendRequest(input: unknown): NudgeDraft & {
  invoiceId: string;
  expectedNudgeCount: number;
} {
  const body = record(input);
  if (typeof body.body !== "string" || !body.body.trim()) {
    throw new ValidationError("Email body is required.");
  }
  if (body.body.length > 5000) throw new ValidationError("Email body must be 5000 characters or fewer.");
  return {
    invoiceId: uuid(body.invoiceId),
    subject: text(body.subject, "Subject", 200),
    body: body.body.replace(/\r\n/g, "\n").trim(),
    expectedNudgeCount: integer(body.expectedNudgeCount, "expectedNudgeCount", 0, 1000),
  };
}
