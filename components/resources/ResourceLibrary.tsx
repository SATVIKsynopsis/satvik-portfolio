"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { I } from "@/components/blog/icons";
import { applyFilters, filtersFromParams, filtersToQuery, isFiltering, NO_FILTERS, type Facet, type Filters } from "@/lib/resources/filter";
import { START_HERE } from "@/lib/resources/start-here";
import { LEVELS, RESOURCE_TYPES, type Library, type PublicResource } from "@/lib/resources/types";
import { cn } from "@/lib/utils";
import { trackSearch } from "./LibraryTracker";
import ResourceCard from "./ResourceCard";

/** One of the site's own articles, linked from the library. */
export type OwnPost = { title: string; description: string; url: string };

type Option = { value: string; label: string };

export default function ResourceLibrary({ library, posts }: { library: Library; posts: OwnPost[] }) {
  const { resources, categories, collections } = library;
  const params = useSearchParams();
  const [filters, setFilters] = useState<Filters>(() => filtersFromParams(params));
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const written = useRef(filtersToQuery(filters));

  // State drives the list instantly; the URL follows so any view can be shared.
  const update = useCallback((next: Filters, delay = 0) => {
    setFilters(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      written.current = filtersToQuery(next);
      window.history.replaceState(null, "", `/resources${written.current}`);
    }, delay);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  // The URL changed some other way (nav link, back button): follow it.
  useEffect(() => {
    const fromUrl = filtersFromParams(params);
    if (filtersToQuery(fromUrl) === written.current) return;
    written.current = filtersToQuery(fromUrl);
    setFilters(fromUrl);
  }, [params]);

  // Insights: what people look for, once they stop typing. A shared ?q= link isn't a search.
  const lastSearch = useRef(filters.q);
  useEffect(() => {
    if (filters.q === lastSearch.current) return;
    const t = setTimeout(() => {
      lastSearch.current = filters.q;
      trackSearch(filters.q);
    }, 1500);
    return () => clearTimeout(t);
  }, [filters.q]);

  // "/" focuses search, as on the blog.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !/INPUT|TEXTAREA|SELECT/.test(t.tagName)) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const { results, counts } = useMemo(() => applyFilters(resources, filters), [resources, filters]);
  const filtering = isFiltering(filters);
  const categoryName = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c.name])), [categories]);

  // Unfiltered, the page reads as a set of collections; anything uncollected goes last.
  const sections = useMemo(() => {
    const known = new Set(collections.map((c) => c.id));
    return [
      ...collections.map((c) => ({ ...c, items: resources.filter((r) => r.collection === c.id) })),
      { id: "more", name: known.size ? "More Resources" : "All Resources", description: "", items: resources.filter((r) => !known.has(r.collection)) },
    ].filter((s) => s.items.length);
  }, [collections, resources]);

  const path = START_HERE.flatMap((s) => {
    const r = resources.find((x) => x.slug === s.slug);
    return r ? [{ ...s, r }] : [];
  });

  // Only offer options the library actually uses.
  const used = (k: Facet, options: Option[]) => options.filter((o) => resources.some((r) => r[k] === o.value));
  const same = (v: string): Option => ({ value: v, label: v });
  const facets: { key: Facet; label: string; all: string; options: Option[] }[] = [
    { key: "category", label: "Category", all: "All categories", options: used("category", categories.map((c) => ({ value: c.id, label: c.name }))) },
    { key: "type", label: "Type", all: "All types", options: used("type", RESOURCE_TYPES.map(same)) },
    { key: "level", label: "Difficulty", all: "All levels", options: used("level", LEVELS.map(same)) },
  ];

  const onTag = (tag: string) => {
    update({ ...NO_FILTERS, q: tag });
    input.current?.scrollIntoView({ block: "center" });
  };
  const clear = () => {
    update(NO_FILTERS);
    input.current?.focus();
  };

  if (!resources.length) {
    return (
      <div className="mb-20 rounded-xl border border-dashed border-line px-6 py-16 text-center">
        <p className="font-serif text-2xl text-fg">The shelves are being stocked.</p>
        <p className="mt-2 text-muted">The first resources will appear here soon.</p>
      </div>
    );
  }

  const grid = (items: PublicResource[]) => (
    <ul className="grid gap-5 md:grid-cols-2">
      {items.map((r) => (
        <li key={r.id}>
          <ResourceCard resource={r} category={categoryName[r.category]} onTag={onTag} />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="border-t border-line pt-6 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12 lg:pt-8">
      <div role="search" aria-label="Resources" className="lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:-mr-7 lg:self-start lg:overflow-y-auto lg:pb-8 lg:pr-4 lg:[scrollbar-color:var(--color-border)_transparent] lg:[scrollbar-width:thin]">
        <div className="relative">
          <label htmlFor="resource-search" className="sr-only">
            Search resources by title, description, author or tag
          </label>
          <I.Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            ref={input}
            id="resource-search"
            type="search"
            value={filters.q}
            onChange={(e) => update({ ...filters, q: e.target.value }, 300)}
            placeholder="Search resources…"
            autoComplete="off"
            maxLength={100}
            className="h-11 w-full rounded-lg border border-line bg-bg pl-10 pr-3 text-base text-fg placeholder:text-muted focus:border-fg focus:outline-none lg:text-[0.9375rem]"
          />
        </div>

        {/* Phones and tablets: native selects. Desktop: the full index. */}
        <div className="mt-3 grid gap-2 sm:grid-cols-3 lg:hidden">
          {facets.map((f) => (
            <select
              key={f.key}
              aria-label={f.label}
              value={filters[f.key]}
              onChange={(e) => update({ ...filters, [f.key]: e.target.value })}
              className={cn("h-11 w-full min-w-0 rounded-lg border bg-bg px-3 text-base text-fg focus:border-fg focus:outline-none sm:text-sm", filters[f.key] ? "border-fg" : "border-line")}
            >
              <option value="">{f.all}</option>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label} ({counts[f.key][o.value] ?? 0})
                </option>
              ))}
            </select>
          ))}
        </div>
        <div className="hidden lg:block">
          {facets.map((f) => (
            <fieldset key={f.key} className="mt-7">
              <legend className="mb-2 text-[0.8125rem] font-semibold text-fg">{f.label}</legend>
              <ul>
                {f.options.map((o) => {
                  const on = filters[f.key] === o.value;
                  const n = counts[f.key][o.value] ?? 0;
                  return (
                    <li key={o.value}>
                      <button
                        type="button"
                        aria-pressed={on}
                        disabled={!n && !on}
                        onClick={() => update({ ...filters, [f.key]: on ? "" : o.value })}
                        className={cn(
                          "flex w-full items-baseline justify-between gap-2 py-1 text-left text-sm leading-snug transition-colors disabled:opacity-40",
                          on ? "font-semibold text-accent" : "text-muted enabled:hover:text-fg",
                        )}
                      >
                        {o.label}
                        <span className="text-xs font-normal tabular-nums">{n}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          ))}
        </div>
      </div>

      <div className="min-w-0 pb-20 pt-8 lg:pt-0">
        <p className="sr-only" role="status">
          {filtering ? `${results.length} ${results.length === 1 ? "resource matches" : "resources match"}` : ""}
        </p>
        {filtering ? (
          <section aria-labelledby="results-heading">
            <div className="mb-6 flex min-h-11 flex-wrap items-center justify-between gap-3">
              <h2 id="results-heading" className="font-serif text-2xl font-semibold tracking-tight text-fg">
                {results.length} of {resources.length} resources
              </h2>
              <button type="button" onClick={clear} className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:text-accent-hover">
                <I.X className="h-3.5 w-3.5" /> Clear all filters
              </button>
            </div>
            {results.length ? (
              grid(results)
            ) : (
              <div className="rounded-xl border border-dashed border-line px-6 py-16 text-center">
                <p className="font-serif text-2xl text-fg">Nothing matches that combination.</p>
                <p className="mt-2 text-muted">Try a broader term, or drop one of the filters.</p>
                <button type="button" onClick={clear} className="mt-6 rounded-lg bg-fg px-5 py-2.5 text-sm font-semibold text-bg transition-colors hover:bg-accent">
                  Show all {resources.length} resources
                </button>
              </div>
            )}
          </section>
        ) : (
          <div className="space-y-16">
            {(path.length > 0 || posts.length > 0) && (
              <div className="space-y-10">
                {path.length > 0 && (
                  <section aria-labelledby="start-heading" className="rounded-xl border border-fg p-5 sm:p-7">
                    <h2 id="start-heading" className="font-serif text-[1.75rem] font-semibold leading-tight tracking-tight text-fg">
                      Start here
                    </h2>
                    <p className="mt-2 text-muted">New to compilers? Take these in order and skip the rest for now.</p>
                    <ol className="mt-6 grid gap-x-8 gap-y-6 md:grid-cols-3">
                      {path.map(({ r, step, why }, i) => (
                        <li key={r.id} className="border-t border-line pt-4">
                          <p className="text-sm text-muted">
                            {i + 1}. {step}
                          </p>
                          <h3 className="mt-1 font-serif text-lg font-semibold leading-snug text-fg">
                            <a href={r.url} target="_blank" rel="noopener noreferrer" data-track-resource={r.id} data-track-from="start-here" className="transition-colors hover:text-accent">
                              {r.title} <I.External className="inline h-3.5 w-3.5 align-baseline text-muted" />
                              <span className="sr-only"> (opens in a new tab)</span>
                            </a>
                          </h3>
                          <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{why}</p>
                        </li>
                      ))}
                    </ol>
                  </section>
                )}
                {posts.length > 0 && (
                  <section aria-labelledby="posts-heading">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <h2 id="posts-heading" className="font-serif text-xl font-semibold tracking-tight text-fg">
                        From my blog
                      </h2>
                      <Link href="/blog" className="text-sm font-medium text-muted hover:text-accent">
                        All articles
                      </Link>
                    </div>
                    <ul className="mt-3 divide-y divide-line border-y border-line">
                      {posts.map((p) => (
                        <li key={p.url}>
                          <Link href={p.url} data-track-post={p.url.split("/").pop()} className="group block py-4">
                            <span className="font-semibold text-fg transition-colors group-hover:text-accent">{p.title}</span>
                            {p.description && <span className="mt-1 block text-[0.9375rem] leading-relaxed text-muted">{p.description}</span>}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            )}
            {sections.map((s) => (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-heading`} className="scroll-mt-24">
                <div className="mb-6">
                  <h2 id={`${s.id}-heading`} className="font-serif text-[1.75rem] font-semibold leading-tight tracking-tight text-fg">
                    {s.name}
                  </h2>
                  {s.description && <p className="mt-2 max-w-2xl text-muted">{s.description}</p>}
                </div>
                {grid(s.items)}
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
