"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import ButtonLink from "@/components/ui/ButtonLink";
import Logo from "@/components/ui/Logo";
import { navLinks, site } from "@/lib/site";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800/80 bg-ink/70 backdrop-blur-xl">
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />

        <ul className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="rounded text-sm text-zinc-400 transition-colors hover:text-white">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-2 md:flex">
          <ButtonLink href={site.links.signIn} variant="ghost" size="sm">
            Sign In
          </ButtonLink>
          <ButtonLink href={site.links.signUp} size="sm">
            Start Recovering Free
          </ButtonLink>
        </div>

        <button
          type="button"
          className="grid size-10 place-items-center rounded-lg border border-zinc-800 text-zinc-200 md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </nav>

      {open && (
        <div id="mobile-menu" className="animate-rise border-t border-zinc-800 px-4 pt-2 pb-4 md:hidden">
          <ul>
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} onClick={close} className="block rounded py-3 text-zinc-300">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-2 grid gap-2">
            <ButtonLink href={site.links.signIn} variant="secondary" onClick={close}>
              Sign In
            </ButtonLink>
            <ButtonLink href={site.links.signUp} onClick={close}>
              Start Recovering Free
            </ButtonLink>
          </div>
        </div>
      )}
    </header>
  );
}
