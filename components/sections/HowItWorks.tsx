import { BellOff, CircleCheck, FilePlus, Sparkles, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import SectionHeading from "@/components/ui/SectionHeading";
import { toneOptions } from "@/lib/email-templates";

type StepCardProps = {
  step: number;
  icon: LucideIcon;
  title: string;
  description: string;
  className: string;
  children: ReactNode;
};

function StepCard({ step, icon: Icon, title, description, className, children }: StepCardProps) {
  return (
    <li
      className={`glass flex flex-col gap-6 rounded-2xl p-6 transition-colors duration-300 hover:border-zinc-700 sm:p-8 ${className}`}
    >
      <div className="flex-1">
        <div className="flex items-center justify-between">
          <span className="grid size-10 place-items-center rounded-xl border border-brand/30 bg-brand/10 text-brand">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <span className="text-sm text-zinc-400/80 tabular-nums">Step {step}</span>
        </div>
        <h3 className="mt-5 font-display text-xl font-bold tracking-tight text-white">{title}</h3>
        <p className="mt-2 max-w-md text-sm leading-6 text-zinc-400">{description}</p>
      </div>
      {children}
    </li>
  );
}

const invoiceFields = [
  { label: "Client", value: "Acme Corp" },
  { label: "Amount", value: "$2,500.00" },
  { label: "Payment terms", value: "Net 14" },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="border-t border-zinc-900 py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          id="how-title"
          title="From overdue to paid in three steps"
          description="Add the invoice once. PayNudge handles the follow-up until the money arrives."
        />

        <ol className="mt-14 grid gap-4 lg:grid-cols-5">
          <StepCard
            step={1}
            icon={FilePlus}
            title="Add Overdue Invoice"
            description="Enter the client, amount and due date. It takes 15 seconds."
            className="lg:col-span-2"
          >
            <dl className="divide-y divide-zinc-800 rounded-xl border border-zinc-800 bg-ink/70 px-4">
              {invoiceFields.map((field) => (
                <div key={field.label} className="flex justify-between gap-4 py-3 text-sm">
                  <dt className="text-zinc-400/80">{field.label}</dt>
                  <dd className="font-medium text-zinc-200 tabular-nums">{field.value}</dd>
                </div>
              ))}
            </dl>
          </StepCard>

          <StepCard
            step={2}
            icon={Sparkles}
            title="AI Crafts Human-Like Nudges"
            description="Each reminder reads like you wrote it, and the tone escalates automatically as the delay grows."
            className="lg:col-span-3"
          >
            <ul className="grid gap-3 sm:grid-cols-3">
              {toneOptions.map((option, index) => (
                <li key={option.id} className="rounded-xl border border-zinc-800 bg-ink/70 p-4">
                  <div aria-hidden="true" className="flex gap-1">
                    {toneOptions.map((bar, barIndex) => (
                      <span
                        key={bar.id}
                        className={`h-1 flex-1 rounded-full ${barIndex <= index ? "bg-brand" : "bg-zinc-800"}`}
                      />
                    ))}
                  </div>
                  <p className="mt-3 text-sm font-medium text-zinc-200">{option.label.slice(3)}</p>
                  <p className="mt-1 text-xs text-zinc-400/80 tabular-nums">
                    Days {option.fromDay}–{option.toDay}
                  </p>
                </li>
              ))}
            </ul>
          </StepCard>

          <StepCard
            step={3}
            icon={CircleCheck}
            title="Get Paid & Auto-Stop"
            description="Mark the invoice paid and every scheduled reminder stops immediately."
            className="lg:col-span-5 lg:flex-row lg:items-center lg:gap-12"
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:w-[34rem]">
              <div className="rounded-xl border border-brand/40 bg-brand/10 p-4">
                <p className="flex items-center gap-2 text-sm font-medium text-emerald-300">
                  <CircleCheck className="size-4" aria-hidden="true" />
                  Paid
                </p>
                <p className="mt-2 font-display text-3xl font-bold text-brand tabular-nums">$2,500.00</p>
                <p className="mt-1 text-xs text-zinc-400">Acme Corp</p>
              </div>
              <div className="flex flex-col justify-center rounded-xl border border-zinc-800 bg-ink/70 p-4">
                <p className="flex items-center gap-2 text-sm font-medium text-zinc-200">
                  <BellOff className="size-4 text-zinc-400/80" aria-hidden="true" />
                  Reminders stopped
                </p>
                <p className="mt-3 text-sm text-zinc-400/80 line-through">Firm Follow-up</p>
                <p className="mt-1 text-sm text-zinc-400/80 line-through">Final Notice</p>
              </div>
            </div>
          </StepCard>
        </ol>
      </div>
    </section>
  );
}
