import Link from "next/link";
import Logo from "@/components/ui/Logo";
import { navLinks, site } from "@/lib/site";

const quickLinks = [
  ...navLinks,
  { label: "Sign In", href: site.links.signIn },
  { label: "Start Free", href: site.links.signUp },
];

export default function Footer() {
  return (
    <footer className="border-t border-zinc-800">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-3 text-sm leading-6 text-zinc-400">
              Payment reminders that stay polite, get firmer when they need to, and stop once you&apos;re paid.
            </p>
          </div>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-8 gap-y-3">
              {quickLinks.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="rounded text-sm text-zinc-400 transition-colors hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <p className="mt-10 border-t border-zinc-900 pt-6 text-sm text-zinc-400/80">
          © {new Date().getFullYear()} {site.name}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
