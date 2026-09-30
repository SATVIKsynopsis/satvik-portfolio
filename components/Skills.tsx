import { skills } from "@/lib/portfolio";
import Reveal from "./Reveal";
import Section from "./Section";

export default function Skills() {
  return (
    <Section id="skills" title="Skills">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-8">
        {skills.map((group, i) => (
          <Reveal key={group.label} delay={i * 60}>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-[0.05em] text-fg">{group.label}</h3>
            <ul className="flex flex-wrap gap-2">
              {group.items.map((item) => (
                <li
                  key={item}
                  className="rounded-full border border-line bg-subtle px-4 py-1 text-[0.8125rem] font-medium text-muted transition-colors hover:border-accent hover:text-accent"
                >
                  {item}
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
