import { useRef, type KeyboardEvent } from "react";
import { toneOptions, type Tone } from "@/lib/email-templates";

type ToneTabsProps = {
  selected: Tone;
  onSelect: (tone: Tone) => void;
};

export default function ToneTabs({ selected, onSelect }: ToneTabsProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const last = toneOptions.length - 1;
    const targets: Record<string, number> = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    const next = targets[event.key];
    if (next === undefined) return;
    event.preventDefault();
    onSelect(toneOptions[next].id);
    refs.current[next]?.focus();
  };

  return (
    <div role="tablist" aria-label="Email tone" className="grid grid-cols-3 gap-1 rounded-xl border border-zinc-800 bg-ink p-1">
      {toneOptions.map((option, index) => {
        const active = option.id === selected;
        return (
          <button
            key={option.id}
            ref={(node) => {
              refs.current[index] = node;
            }}
            type="button"
            role="tab"
            id={`tone-tab-${option.id}`}
            aria-selected={active}
            aria-controls="email-preview"
            tabIndex={active ? 0 : -1}
            onClick={() => onSelect(option.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={`min-h-11 rounded-lg px-2 py-2 text-xs font-medium transition duration-200 sm:text-sm ${
              active
                ? "bg-zinc-800 text-white shadow-[inset_0_-2px_0_var(--color-brand)]"
                : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
