import Link from "next/link";
import { Cover } from "@/components/blog/PostCard";
import { I } from "@/components/blog/icons";
import { formatDate } from "@/lib/blog/content";
import { resourceUrl, type PublicResource } from "@/lib/resources/types";

type Props = {
  resource: PublicResource;
  category?: string;
  /** Set where tags can filter the list in place. */
  onTag?: (tag: string) => void;
  as?: "h2" | "h3";
};

export default function ResourceCard({ resource: r, category, onTag, as: H = "h3" }: Props) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-line transition-colors hover:border-muted">
      {r.image && (
        <div className="relative aspect-[2/1] border-b border-line bg-subtle">
          <Cover image={r.image} sizes="(max-width: 768px) 100vw, 420px" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <p className="flex items-baseline justify-between gap-3 text-xs text-muted">
          <span>
            <span className="font-semibold text-fg">{r.type}</span> · {r.level}
          </span>
          <time dateTime={r.publishedAt} title="Date added" className="shrink-0">
            {formatDate(r.publishedAt, { day: undefined, month: "short" })}
          </time>
        </p>
        <H className="mt-3 font-serif text-xl font-semibold leading-snug tracking-[-0.01em] text-fg">
          <Link href={resourceUrl(r.slug)} className="transition-colors hover:text-accent">
            {r.title}
          </Link>
        </H>
        <p className="mt-1 line-clamp-2 text-sm text-muted">{r.author}</p>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-fg">{r.description}</p>
        {r.tags.length > 0 && (
          <ul aria-label="Tags" className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-[0.8125rem] text-muted">
            {r.tags.map((t) => (
              <li key={t}>
                {onTag ? (
                  <button type="button" onClick={() => onTag(t)} className="text-left hover:text-accent" aria-label={`Search for ${t}`}>
                    #{t}
                  </button>
                ) : (
                  <Link href={`/resources?q=${encodeURIComponent(t)}`} className="hover:text-accent">
                    #{t}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-5">
          <span className="text-[0.8125rem] text-muted">{category}</span>
          <a
            href={r.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Explore resource: ${r.title} (opens in a new tab)`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-fg transition-colors hover:text-accent group-hover:text-accent"
          >
            Explore resource <I.External className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </article>
  );
}
