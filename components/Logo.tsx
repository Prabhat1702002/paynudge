import { Zap } from "lucide-react";

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-50">
      <span className="grid size-7 place-items-center rounded-lg bg-emerald-500 text-zinc-950">
        <Zap className="size-4" strokeWidth={2.5} />
      </span>
      PayNudge
    </span>
  );
}
