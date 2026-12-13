import type { PublicResource } from "./types";

export type Filters = { q: string; category: string; type: string; level: string };
export type Facet = "category" | "type" | "level";

export const FACETS: Facet[] = ["category", "type", "level"];
export const NO_FILTERS: Filters = { q: "", category: "", type: "", level: "" };
export const isFiltering = (f: Filters) => !!(f.q.trim() || f.category || f.type || f.level);

const matchesFacets = (r: PublicResource, f: Filters, skip?: Facet) => FACETS.every((k) => k === skip || !f[k] || r[k] === f[k]);

/** Every word must appear in the title, description, tags or author. 0 = no match; title hits rank higher. */
function searchScore(r: PublicResource, terms: string[]) {
  const title = r.title.toLowerCase();
  const rest = `${r.description} ${r.tags.join(" ")} ${r.author}`.toLowerCase();
  let score = 1;
  for (const t of terms) {
    if (title.includes(t)) score += 3;
    else if (rest.includes(t)) score += 1;
    else return 0;
  }
  return score;
}

/** Combines search and all filters, and counts what each filter option would return given the others. */
export function applyFilters(resources: PublicResource[], f: Filters) {
  const terms = f.q.toLowerCase().split(/\s+/).filter(Boolean);
  const found = resources
    .map((r) => ({ r, score: searchScore(r, terms) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score) // stable: equal scores keep library order
    .map((x) => x.r);

  const counts = {} as Record<Facet, Record<string, number>>;
  for (const k of FACETS) {
    counts[k] = {};
    for (const r of found) if (matchesFacets(r, f, k)) counts[k][r[k]] = (counts[k][r[k]] ?? 0) + 1;
  }
  return { results: found.filter((r) => matchesFacets(r, f)), counts };
}

export function filtersFromParams(p: { get(name: string): string | null }): Filters {
  const one = (k: string) => (p.get(k) ?? "").slice(0, 100);
  return { q: one("q"), category: one("category"), type: one("type"), level: one("level") };
}

export function filtersToQuery(f: Filters) {
  const p = new URLSearchParams();
  for (const k of ["q", "category", "type", "level"] as const) if (f[k].trim()) p.set(k, f[k].trim());
  const s = p.toString();
  return s ? `?${s}` : "";
}
