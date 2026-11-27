"use client";

import { useState } from "react";
import DemoForm, { type DemoValues } from "@/components/demo/DemoForm";
import EmailPreview from "@/components/demo/EmailPreview";
import ToneTabs from "@/components/demo/ToneTabs";
import { generateEmail, type Tone } from "@/lib/email-templates";

const initialValues: DemoValues = {
  clientName: "Acme Corp",
  amount: "$2,500",
  daysOverdue: 5,
};

export default function LiveDemo() {
  const [values, setValues] = useState<DemoValues>(initialValues);
  const [tone, setTone] = useState<Tone>("gentle");
  const email = generateEmail({ ...values, tone });

  return (
    <section id="demo" aria-labelledby="demo-title" className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
      <div className="rounded-3xl border border-zinc-800 bg-zinc-950/60 p-3 shadow-[0_0_80px_-30px_rgb(16_185_129/0.45)] sm:p-5">
        <div className="px-2 pt-2 pb-5 sm:px-3">
          <h2 id="demo-title" className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
            Try it on a real invoice
          </h2>
          <p className="mt-1.5 text-sm text-zinc-400">
            Change the details and your reminder rewrites itself. No sign-up needed.
          </p>
        </div>

        <ToneTabs selected={tone} onSelect={setTone} />

        <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <DemoForm values={values} tone={tone} onChange={setValues} onToneChange={setTone} />
          <EmailPreview email={email} tone={tone} clientName={values.clientName} />
        </div>
      </div>
    </section>
  );
}
