import { ArrowRight, TrendingUp } from "lucide-react";
import ButtonLink from "@/components/ui/ButtonLink";
import { site } from "@/lib/site";

export default function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative">
      <div aria-hidden="true" className="hero-glow pointer-events-none absolute inset-x-0 top-0 h-[34rem]" />
      <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 pt-16 pb-14 text-center sm:px-6 sm:pt-24 sm:pb-16">
        <p className="rounded-full border border-brand/30 bg-brand/10 px-4 py-1.5 text-xs font-medium text-emerald-300 sm:text-sm">
          ✨ AI-Powered Payment Recovery for Freelancers &amp; Agencies
        </p>
        <h1
          id="hero-title"
          className="mt-7 font-display text-4xl leading-[1.08] font-extrabold tracking-tight text-balance text-white sm:text-6xl lg:text-7xl"
        >
          Stop chasing clients. Let AI politely collect your unpaid invoices.
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-7 text-pretty text-zinc-400 sm:text-lg sm:leading-8">
          Automate polite, firm, and final payment reminders written by AI—so you get paid 3x faster without awkward
          emails.
        </p>
        <ButtonLink href={site.links.signUp} size="lg" className="group mt-9 w-full sm:w-auto">
          Recover Your First 3 Invoices Free
          <ArrowRight className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </ButtonLink>
        <p className="glass mt-6 inline-flex items-center gap-2.5 rounded-full py-2 pr-4 pl-2.5 text-left text-xs text-zinc-300 tabular-nums sm:text-sm">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand/15 text-brand">
            <TrendingUp className="size-3.5" aria-hidden="true" />
          </span>
          {site.socialProof}
        </p>
      </div>
    </section>
  );
}
