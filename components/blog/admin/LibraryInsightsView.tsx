"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import ThemeToggle from "@/components/ThemeToggle";
import type { RangeKey } from "@/lib/blog/insights";
import type { LibraryInsights, ResourceInsight } from "@/lib/resources/insights";
import { CLICK_PLACES } from "@/lib/resources/metrics";
import { resourceUrl } from "@/lib/resources/types";
import { cn } from "@/lib/utils";
import { I } from "../icons";
import { Breakdown, DailyChart, fmt, RANGE_LABEL, RangePicker, regionName, shortDay, sourceLabel, Tiles } from "./insights-ui";

const METRICS = [
  { key: "visitors", label: "Visitors" },
  { key: "clicks", label: "Clicks" },
  { key: "opens", label: "Page opens" },
] as const;
const TOP = 15;

type Props = { data: LibraryInsights | null; error: string | null; range: RangeKey };

export default function LibraryInsightsView({ data, error, range }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const setRange = (r: RangeKey) => startTransition(() => router.push(`/blog/admin/resources/insights${r === "30d" ? "" : `?range=${r}`}`, { scroll: false }));

  return (
    <div className="min-h-dvh bg-bg">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-wide items-center justify-between gap-4 px-5 py-4 lg:px-8">
          <div className="flex items-center gap-1">
            <Link href="/blog/admin/resources" className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-muted hover:text-fg">
              <I.ArrowLeft className="h-4 w-4" /> Resources
            </Link>
            <Link href="/blog/admin/insights" className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-muted hover:text-fg">
              <I.Chart className="h-4 w-4" /> Article insights
            </Link>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-wide px-5 py-10 lg:px-8">
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-fg">Resource insights</h1>
        <p className="mt-1 text-sm text-muted">Who visits /resources, what they open and what they search for.</p>

        <div className="sticky top-0 z-10 -mx-5 mt-6 flex flex-wrap items-center gap-3 border-b border-line bg-bg px-5 py-3 lg:-mx-8 lg:px-8">
          <RangePicker range={range} onChange={setRange} />
          {pending && <span className="text-xs text-muted" role="status">Updating…</span>}
        </div>

        {error && (
          <div role="alert" className="mt-6 rounded-lg border border-accent px-4 py-3 text-sm text-fg">
            <strong className="text-accent">Couldn’t load insights.</strong> {error}
          </div>
        )}

        {data && (
          <div className={cn("transition-opacity", pending && "opacity-60")}>
            {!data.trackingSince && (
              <p className="mt-6 rounded-lg border border-dashed border-line px-4 py-3 text-sm text-muted">
                {range === "all" ? "Nothing recorded yet. Counting starts with the next visit to /resources." : "Nothing recorded in this period."}
              </p>
            )}
            <Tiles
              label={`Totals for ${RANGE_LABEL[range]}`}
              className="md:grid-cols-3 xl:grid-cols-5"
              tiles={[
                { label: "Visitors", value: data.totals.visitors, before: data.previous?.visitors, help: "Browsers that opened any library page, once per day each. Bots excluded." },
                { label: "Clicks to resources", value: data.totals.clicks, before: data.previous?.clicks, help: "Clicks through to the original book, paper or tool." },
                { label: "Resource pages opened", value: data.totals.opens, before: data.previous?.opens, help: "Views of a resource’s own page on your site." },
                { label: "Searches", value: data.totals.searches, before: data.previous?.searches, help: "Search terms typed or tags clicked." },
                { label: "Clicks to your blog", value: data.totals.posts, before: data.previous?.posts, help: "Clicks on the “From my blog” articles." },
              ]}
            />
            <DailyChart series={data.series} metrics={METRICS} />
            <ResourceTable rows={data.resources} />
            <div className="mt-8 grid gap-6 lg:grid-cols-3">
              <Breakdown title="Searches" hint="What visitors looked for" rows={data.searches} label={(q) => q} />
              <Breakdown title="Found nothing" hint="Searches with no match: ideas for what to add" rows={data.noResults} label={(q) => q} />
              <Breakdown title="Your articles" hint="Clicks from the “From my blog” section" rows={data.posts} label={(t) => t} />
              <Breakdown title="Sources" hint="Where visitors came from (referrer, or a utm_source / ref tag)" rows={data.sources} label={sourceLabel} />
              <Breakdown title="Countries" hint="From Vercel’s edge network" rows={data.countries} label={regionName} />
              <Breakdown title="Devices" rows={data.devices} label={(d) => d[0].toUpperCase() + d.slice(1)} />
              <Breakdown title="Where they clicked" hint="Which link led to the resource" rows={data.places} label={(p) => CLICK_PLACES[p] ?? p} />
            </div>
            <ul className="mt-10 grid gap-x-8 gap-y-1.5 border-t border-line pt-6 text-xs leading-relaxed text-muted md:grid-cols-2">
              <li>Visitors, clicks, page opens and searches each count once per browser per day. Your own visits count too.</li>
              <li>Only daily totals are stored: no IP addresses and no per-visitor history. Search terms are kept as typed, in lower case.</li>
              <li>
                Days are in {data.timeZone}
                {range === "all" && data.trackingSince ? `; tracking started ${shortDay(data.trackingSince, { month: "short", day: "numeric", year: "numeric" })}` : ""}.
              </li>
            </ul>
          </div>
        )}
      </main>
    </div>
  );
}

function ResourceTable({ rows }: { rows: ResourceInsight[] }) {
  const [sort, setSort] = useState<"clicks" | "opens">("clicks");
  const [all, setAll] = useState(false);
  const other = sort === "clicks" ? "opens" : "clicks";
  const sorted = [...rows].sort((a, b) => b[sort] - a[sort] || b[other] - a[other]);
  const head = (key: "clicks" | "opens", label: string) => (
    <th scope="col" aria-sort={sort === key ? "descending" : "none"} className="px-3 py-2.5 text-right font-medium">
      <button type="button" onClick={() => setSort(key)} className={cn("whitespace-nowrap hover:text-fg", sort === key && "text-fg")}>
        {label} <span aria-hidden className={cn("text-[0.625rem]", sort !== key && "opacity-0")}>▼</span>
      </button>
    </th>
  );
  return (
    <section aria-labelledby="resources-title" className="mt-8">
      <h2 id="resources-title" className="text-base font-semibold text-fg">Most popular resources</h2>
      <div className="mt-3 overflow-x-auto rounded-xl border border-line">
        <table className="w-full text-sm">
          <thead className="bg-subtle text-[0.8125rem] text-muted">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left font-medium">Resource</th>
              {head("clicks", "Clicks")}
              {head("opens", "Page opens")}
            </tr>
          </thead>
          <tbody>
            {(all ? sorted : sorted.slice(0, TOP)).map((r) => (
              <tr key={r.id} className="border-t border-line">
                <td className="px-3 py-2.5">
                  {r.status === "published" ? (
                    <a href={resourceUrl(r.slug)} target="_blank" rel="noreferrer" className="font-semibold text-fg hover:text-accent">
                      {r.title}
                    </a>
                  ) : (
                    <span className="font-semibold text-fg">{r.title}</span>
                  )}
                  <span className="mt-0.5 block text-xs text-muted">{r.status === "published" ? r.category : "Draft"}</span>
                </td>
                {([r.clicks, r.opens] as const).map((n, i) => (
                  <td key={i} className={cn("px-3 py-2.5 text-right tabular-nums", n ? "text-fg" : "text-muted")}>{fmt(n)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > TOP && (
        <button type="button" onClick={() => setAll(!all)} className="mt-3 text-sm font-semibold text-accent hover:underline">
          {all ? `Show top ${TOP}` : `Show all ${rows.length}`}
        </button>
      )}
    </section>
  );
}
