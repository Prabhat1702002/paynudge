import { WandSparkles } from "lucide-react";
import { MAX_DAYS, MIN_DAYS, pluralizeDays, suggestedTone, type Tone } from "@/lib/email-templates";

export type DemoValues = {
  clientName: string;
  amount: string;
  daysOverdue: number;
};

type DemoFormProps = {
  values: DemoValues;
  tone: Tone;
  onChange: (values: DemoValues) => void;
  onToneChange: (tone: Tone) => void;
};

const inputClass =
  "mt-2 h-11 w-full rounded-lg border border-zinc-800 bg-ink px-3.5 text-base text-white tabular-nums transition-colors placeholder:text-zinc-600 hover:border-zinc-700 focus:border-brand focus:ring-3 focus:ring-brand/20 focus:outline-none sm:text-sm";

export default function DemoForm({ values, tone, onChange, onToneChange }: DemoFormProps) {
  const update = <Key extends keyof DemoValues>(key: Key, value: DemoValues[Key]) =>
    onChange({ ...values, [key]: value });
  const suggestion = suggestedTone(values.daysOverdue);
  const progress = ((values.daysOverdue - MIN_DAYS) / (MAX_DAYS - MIN_DAYS)) * 100;

  return (
    <form className="glass flex flex-col gap-5 rounded-2xl p-5" onSubmit={(event) => event.preventDefault()}>
      <label className="block text-sm font-medium text-zinc-300">
        Client Name
        <input
          type="text"
          className={inputClass}
          value={values.clientName}
          maxLength={60}
          placeholder="Acme Corp"
          autoComplete="off"
          onChange={(event) => update("clientName", event.target.value)}
        />
      </label>

      <label className="block text-sm font-medium text-zinc-300">
        Invoice Amount
        <input
          type="text"
          inputMode="decimal"
          className={inputClass}
          value={values.amount}
          maxLength={20}
          placeholder="$2,500"
          autoComplete="off"
          onChange={(event) => update("amount", event.target.value)}
        />
      </label>

      <div>
        <div className="flex items-baseline justify-between text-sm font-medium">
          <label htmlFor="days-overdue" className="text-zinc-300">
            Days Overdue
          </label>
          <output htmlFor="days-overdue" className="text-white tabular-nums">
            {pluralizeDays(values.daysOverdue)}
          </output>
        </div>
        <input
          id="days-overdue"
          type="range"
          min={MIN_DAYS}
          max={MAX_DAYS}
          step={1}
          value={values.daysOverdue}
          aria-valuetext={pluralizeDays(values.daysOverdue)}
          onChange={(event) => update("daysOverdue", Number(event.target.value))}
          style={{
            background: `linear-gradient(to right, var(--color-brand) ${progress}%, var(--color-zinc-800) ${progress}%)`,
          }}
          className="mt-4 h-1.5 w-full cursor-pointer appearance-none rounded-full [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-4 [&::-moz-range-thumb]:border-brand [&::-moz-range-thumb]:bg-white [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-brand [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-110"
        />
        <div className="mt-2.5 flex justify-between text-xs text-zinc-400/80 tabular-nums">
          <span>{pluralizeDays(MIN_DAYS)}</span>
          <span>{pluralizeDays(MAX_DAYS)}</span>
        </div>
      </div>

      <div aria-live="polite" className="mt-auto rounded-xl border border-zinc-800 bg-ink/60 p-3.5 text-sm">
        <p className="text-zinc-400">
          At {pluralizeDays(values.daysOverdue)}, we suggest{" "}
          <span className="font-medium text-zinc-100">{suggestion.label.slice(3)}</span>.
        </p>
        {suggestion.id === tone ? (
          <p className="mt-2 flex h-8 items-center text-emerald-400">You&apos;re using the suggested tone.</p>
        ) : (
          <button
            type="button"
            onClick={() => onToneChange(suggestion.id)}
            className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-md border border-brand/40 bg-brand/10 px-2.5 font-medium text-emerald-300 transition hover:bg-brand/20 active:scale-[0.98]"
          >
            <WandSparkles className="size-3.5" aria-hidden="true" />
            Use suggested tone
          </button>
        )}
      </div>
    </form>
  );
}
