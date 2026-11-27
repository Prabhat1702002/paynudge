export const site = {
  name: "PayNudge",
  description:
    "Automate polite, firm, and final payment reminders written by AI, so freelancers and agencies get paid faster without awkward emails.",
  socialProof: "Trusted by 1,200+ freelancers recovering $4.2M+ in overdue invoices",
  links: {
    signIn: "/sign-in",
    signUp: "/sign-up",
    demo: "/#demo",
  },
} as const;

export const navLinks = [
  { label: "How it Works", href: "/#how-it-works" },
  { label: "Live Demo", href: "/#demo" },
  { label: "Pricing", href: "/#pricing" },
] as const;
