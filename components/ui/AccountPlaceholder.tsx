import ButtonLink from "@/components/ui/ButtonLink";
import Logo from "@/components/ui/Logo";
import { site } from "@/lib/site";

export default function AccountPlaceholder({ title }: { title: string }) {
  return (
    <main className="hero-glow flex min-h-screen flex-col items-center justify-center px-4">
      <Logo />
      <div className="glass mt-8 w-full max-w-sm rounded-2xl p-8 text-center">
        <h1 className="font-display text-2xl font-bold tracking-tight text-white">{title}</h1>
        <p className="mt-3 text-sm leading-6 text-zinc-400">
          Accounts aren&apos;t open yet. You can still write a payment reminder in the live demo, no sign-up needed.
        </p>
        <ButtonLink href={site.links.demo} className="mt-6 w-full">
          Try the live demo
        </ButtonLink>
        <ButtonLink href="/" variant="ghost" className="mt-2 w-full">
          Back to home
        </ButtonLink>
      </div>
    </main>
  );
}
