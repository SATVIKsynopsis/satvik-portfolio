import { ArrowIcon } from "./icons";
import Reveal from "./Reveal";
import Section from "./Section";

export type ListRow = {
  key: string;
  meta: string; // date column
  sub?: string; // accent line under the date
  title: string;
  body: string;
  highlights?: string[];
  url?: string;
  /** Internal links (e.g. blog posts) open in the same tab. */
  internal?: boolean;
};

// The two-column "date | content" list used by Open Source and Writing.
export default function ListSection({ id, title, rows }: { id: string; title: string; rows: ListRow[] }) {
  return (
    <Section id={id} title={title} className="[&>h2]:mb-0">
      <div className="flex flex-col">
        {rows.map((row, i) => (
          <Reveal
            as="article"
            key={row.key}
            delay={i * 60}
            className="grid grid-cols-1 gap-4 border-b border-line py-8 transition-colors duration-150 last:border-b-0 sm:grid-cols-[140px_1fr] sm:gap-12 sm:py-12 sm:hover:-mx-8 sm:hover:bg-subtle sm:hover:px-8"
          >
            <div className="flex flex-col gap-1">
              {row.meta && (
                <div className="text-[0.8125rem] font-medium uppercase tracking-[0.05em] text-muted sm:text-sm">{row.meta}</div>
              )}
              {row.sub && <p className="text-sm font-medium text-accent">{row.sub}</p>}
            </div>
            <div className="min-w-0">
              <h3 className="mb-2 text-xl font-semibold leading-snug">
                {row.url ? (
                  <a
                    href={row.url}
                    {...(row.internal ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                    className="group grow-underline inline-flex items-center gap-2 text-fg transition-colors hover:text-accent"
                  >
                    <span>{row.title}</span>
                    <ArrowIcon className="h-4 w-4 shrink-0 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                  </a>
                ) : (
                  <span className="text-fg">{row.title}</span>
                )}
              </h3>
              <p className="max-w-2xl text-[0.9375rem] leading-relaxed text-muted">{row.body}</p>
              {row.highlights && (
                <ul className="mt-4 max-w-2xl space-y-2 text-[0.9375rem] leading-relaxed text-muted">
                  {row.highlights.map((h) => (
                    <li key={h} className="flex gap-3">
                      <span aria-hidden className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
