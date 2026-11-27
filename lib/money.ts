import type { Currency } from "./types";

const formatters: Record<Currency, Intl.NumberFormat> = {
  USD: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }),
  INR: new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }),
};

export function formatMoney(amount: number, currency: Currency): string {
  return formatters[currency].format(amount);
}
