import { experience } from "@/lib/portfolio";
import { cn } from "@/lib/utils";
import Reveal from "./Reveal";
import Section from "./Section";

export default function Experience() {
  return (
    <Section id="experience" title="Experience">
      <div className="grid grid-cols-1 gap-6 md:auto-rows-[minmax(180px,auto)] md:grid-cols-4">
        {experience.map((item, i) => (
          <Reveal
            as="article"
            key={item.role + item.org}
            delay={i * 80}
            className={cn(
              "flex flex-col overflow-hidden rounded-xl border border-line bg-subtle p-8 transition-all duration-300",
              "hover:-translate-y-1 hover:border-fg hover:shadow-lift",
              item.size === "large" ? "md:col-span-2 md:row-span-2" : "md:col-span-2",
            )}
          >
            {item.period && <div className="mb-4 text-[0.8125rem] font-medium text-muted">{item.period}</div>}
            <h3 className="mb-1 text-xl font-semibold tracking-[-0.01em] text-fg">{item.role}</h3>
            <p className="mb-4 text-[0.9375rem] font-medium text-accent">{item.org}</p>
            {item.highlights && (
              <ul className="mb-4 space-y-2 text-[0.9375rem] text-muted">
                {item.highlights.map((h) => (
                  <li key={h} className="flex gap-2">
                    <span aria-hidden className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    {h}
                  </li>
                ))}
              </ul>
            )}
            {item.description && <p className="mt-auto text-[0.9375rem] leading-relaxed text-muted">{item.description}</p>}
            {item.tech && <p className="mt-3 text-[0.8125rem] font-medium text-muted">{item.tech}</p>}
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
