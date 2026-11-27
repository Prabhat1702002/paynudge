import Link from "next/link";
import { site } from "@/lib/site";

export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" className="fill-brand" />
      <path
        d="M10 23V9h7a4.5 4.5 0 0 1 0 9h-7"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-ink"
      />
      <circle cx="23" cy="23" r="2.25" className="fill-ink" />
    </svg>
  );
}

export default function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 rounded-md">
      <LogoMark />
      <span className="font-display text-lg font-bold tracking-tight text-white">{site.name}</span>
    </Link>
  );
}
