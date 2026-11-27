type SectionHeadingProps = {
  id: string;
  title: string;
  description: string;
};

export default function SectionHeading({ id, title, description }: SectionHeadingProps) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <h2 id={id} className="font-display text-3xl font-bold tracking-tight text-balance text-white sm:text-4xl">
        {title}
      </h2>
      <p className="mt-4 text-base leading-7 text-pretty text-zinc-400">{description}</p>
    </div>
  );
}
