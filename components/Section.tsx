import { cn } from "@/lib/utils";

type Props = {
  id: string;
  title: string;
  className?: string;
  children: React.ReactNode;
};

export default function Section({ id, title, className, children }: Props) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className={cn("section-bar py-8", className)}>
      <h2 id={`${id}-heading`} className="mb-8 text-base font-medium uppercase tracking-[0.1em] text-muted">
        {title}
      </h2>
      {children}
    </section>
  );
}
