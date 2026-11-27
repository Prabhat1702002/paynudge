import { site } from "@/lib/site";

export type Currency = "USD" | "INR";

export const currencies: readonly { id: Currency; label: string }[] = [
  { id: "USD", label: "USD $" },
  { id: "INR", label: "INR ₹" },
];

export type Plan = {
  name: string;
  summary: string;
  price: Record<Currency, string>;
  cadence: string;
  features: readonly string[];
  cta: { label: string; href: string };
  featured: boolean;
};

export const plans: readonly Plan[] = [
  {
    name: "Starter",
    summary: "For freelancers with a few invoices to chase.",
    price: { USD: "$0", INR: "₹0" },
    cadence: "free",
    features: ["Up to 3 active invoices", "AI email generation", "Manual send"],
    cta: { label: "Start Recovering Free", href: site.links.signUp },
    featured: false,
  },
  {
    name: "Pro",
    summary: "For freelancers and agencies who want follow-ups to run themselves.",
    price: { USD: "$19", INR: "₹1,499" },
    cadence: "per month",
    features: [
      "Unlimited invoices",
      "100% automated daily email sequences via Resend",
      "Custom sender name",
      "Analytics dashboard",
    ],
    cta: { label: "Get Pro", href: site.links.signUp },
    featured: true,
  },
];
