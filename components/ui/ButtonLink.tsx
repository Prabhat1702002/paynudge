import Link from "next/link";
import type { ReactNode } from "react";

const variants = {
  primary:
    "bg-brand text-ink shadow-[0_0_24px_-4px_rgb(16_185_129/0.65)] hover:bg-emerald-400 hover:shadow-[0_0_32px_-2px_rgb(16_185_129/0.8)]",
  secondary: "border border-zinc-800 bg-white/[0.03] text-zinc-100 hover:border-zinc-600 hover:bg-white/[0.07]",
  ghost: "text-zinc-300 hover:bg-white/[0.05] hover:text-white",
} as const;

const sizes = {
  sm: "h-9 px-3.5 text-sm",
  md: "h-11 px-5 text-sm",
  lg: "min-h-12 px-6 py-3 text-base",
} as const;

type ButtonLinkProps = {
  href: string;
  children: ReactNode;
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  className?: string;
  onClick?: () => void;
};

export default function ButtonLink({
  href,
  children,
  variant = "primary",
  size = "md",
  className = "",
  onClick,
}: ButtonLinkProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-lg text-center font-semibold transition duration-200 active:scale-[0.98] ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </Link>
  );
}
