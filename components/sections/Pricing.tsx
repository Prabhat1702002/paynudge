"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import ButtonLink from "@/components/ui/ButtonLink";
import SectionHeading from "@/components/ui/SectionHeading";
import { currencies, plans, type Currency } from "@/lib/pricing";

export default function Pricing() {
  const [currency, setCurrency] = useState<Currency>("USD");

  return (
    <section id="pricing" aria-labelledby="pricing-title" className="border-t border-zinc-900 py-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <SectionHeading
          id="pricing-title"
          title="Simple, transparent pricing"
          description="Start free with 3 invoices. Upgrade when you want reminders to send themselves."
        />

        <div
          role="group"
          aria-label="Currency"
          className="mx-auto mt-8 flex w-fit gap-1 rounded-xl border border-zinc-800 bg-zinc-950 p-1"
        >
          {currencies.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={currency === option.id}
              onClick={() => setCurrency(option.id)}
              className={`h-9 rounded-lg px-5 text-sm font-medium tabular-nums transition duration-200 ${
                currency === option.id ? "bg-zinc-100 text-ink" : "text-zinc-400 hover:text-white"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <ul className="mt-12 grid gap-6 md:grid-cols-2">
          {plans.map((plan) => (
            <li
              key={plan.name}
              className={`glass relative flex flex-col rounded-2xl p-7 sm:p-8 ${
                plan.featured ? "border-brand/60 shadow-[0_0_60px_-20px_rgb(16_185_129/0.55)]" : ""
              }`}
            >
              {plan.featured && (
                <p className="absolute -top-3 left-7 rounded-full bg-brand px-3 py-1 text-xs font-semibold text-ink sm:left-8">
                  Most Popular
                </p>
              )}
              <h3 className="font-display text-xl font-bold text-white">{plan.name}</h3>
              <p className="mt-2 text-sm leading-6 text-zinc-400 md:min-h-12">{plan.summary}</p>
              <p aria-live="polite" className="mt-6 flex items-baseline gap-2">
                <span key={currency} className="animate-rise font-display text-5xl font-extrabold text-white tabular-nums">
                  {plan.price[currency]}
                </span>
                <span className="text-sm text-zinc-400/80">{plan.cadence}</span>
              </p>
              <ul className="mt-8 mb-8 flex-1 space-y-3.5">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex gap-3 text-sm leading-6 text-zinc-300">
                    <Check className="mt-1 size-4 shrink-0 text-brand" aria-hidden="true" />
                    {feature}
                  </li>
                ))}
              </ul>
              <ButtonLink href={plan.cta.href} variant={plan.featured ? "primary" : "secondary"} className="w-full">
                {plan.cta.label}
              </ButtonLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
