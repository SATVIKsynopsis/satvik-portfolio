import { projects } from "@/lib/portfolio";
import { GitHubIcon, RocketIcon } from "./icons";
import Reveal from "./Reveal";
import Section from "./Section";

export default function Projects() {
  return (
    <Section id="projects" title="Projects">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {projects.map((p, i) => (
          <Reveal
            as="article"
            key={p.name}
            delay={(i % 2) * 80}
            className="flex flex-col rounded-xl border border-line bg-subtle p-8 transition-all duration-300 hover:-translate-y-1 hover:border-fg hover:shadow-lift"
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <h3 className="flex-1 text-lg font-semibold text-fg">{p.name}</h3>
              <div className="flex shrink-0 gap-2">
                {p.github && (
                  <a
                    href={p.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${p.name} on GitHub`}
                    data-tip="GitHub"
                    className="tip flex text-muted transition hover:-translate-y-0.5 hover:text-accent"
                  >
                    <GitHubIcon className="h-[18px] w-[18px]" />
                  </a>
                )}
                {p.live && (
                  <a
                    href={p.live}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${p.name} live demo`}
                    data-tip="Live Demo"
                    className="tip flex text-muted transition hover:-translate-y-0.5 hover:text-accent"
                  >
                    <RocketIcon className="h-[18px] w-[18px]" />
                  </a>
                )}
              </div>
            </div>
            <p className="mb-4 flex-1 text-[0.9375rem] leading-relaxed text-muted">{p.description}</p>
            <div className="mt-auto flex items-center justify-between gap-2">
              <span className="text-[0.8125rem] font-medium text-muted">{p.tech}</span>
              <span className="whitespace-nowrap rounded-full border border-line bg-bg px-2 py-0.5 text-xs font-semibold text-muted">
                {p.language}
              </span>
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
