import "server-only";
import path from "path";
import type postgres from "postgres";
import { HttpError } from "@/lib/blog/api";
import { LOCAL_DATA_DIR, mutateFile, readJson } from "@/lib/blog/store/fs";
import { getSql } from "@/lib/blog/store/postgres";
import { DEFAULT_TERMS } from "./defaults";
import type { ResourceFields, ResourceRecord, ResourceStatus, Term, TermKind } from "./types";

// Same two backends as the blog: Postgres in production, a JSON file in local development.

export const resourceNotFound = () => new HttpError(404, "Resource not found");

export type ResourcePatch = Pick<ResourceRecord, "slug" | "status" | "fields" | "publishedAt">;

export interface ResourceStore {
  /** Everything including drafts, most recently edited first. Admin only. */
  list(): Promise<ResourceRecord[]>;
  /** Published resources only, newest first. */
  listPublished(): Promise<ResourceRecord[]>;
  get(id: string): Promise<ResourceRecord | null>;
  insert(records: ResourceRecord[]): Promise<void>;
  update(id: string, patch: ResourcePatch): Promise<ResourceRecord>;
  delete(id: string): Promise<void>;
  /** All categories and collections, in display order. */
  terms(): Promise<Term[]>;
  /** Replaces every term of one kind. */
  saveTerms(kind: TermKind, terms: Term[]): Promise<void>;
}

// ---------------- local file ----------------

type FileData = { resources: ResourceRecord[]; terms: Term[] };
const FILE = path.join(LOCAL_DATA_DIR, "resources.json");
const empty = (): FileData => ({ resources: [], terms: structuredClone(DEFAULT_TERMS) });

function createFsStore(): ResourceStore {
  const read = () => readJson<FileData>(FILE, empty);
  const mutate = <T>(fn: (d: FileData) => T) => mutateFile(FILE, empty, fn);
  return {
    async list() {
      return (await read()).resources.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async listPublished() {
      return (await read()).resources.filter((r) => r.status === "published").sort((a, b) => b.publishedAt!.localeCompare(a.publishedAt!));
    },
    async get(id) {
      return (await read()).resources.find((r) => r.id === id) ?? null;
    },
    async insert(records) {
      await mutate((d) => void d.resources.push(...records));
    },
    update(id, patch) {
      return mutate((d) => {
        const r = d.resources.find((x) => x.id === id);
        if (!r) throw resourceNotFound();
        return { ...Object.assign(r, patch, { updatedAt: new Date().toISOString() }) };
      });
    },
    async delete(id) {
      await mutate((d) => {
        d.resources = d.resources.filter((r) => r.id !== id);
      });
    },
    async terms() {
      return (await read()).terms;
    },
    async saveTerms(kind, terms) {
      await mutate((d) => {
        d.terms = [...d.terms.filter((t) => t.kind !== kind), ...terms];
      });
    },
  };
}

// ---------------- Postgres ----------------

type Row = {
  id: string;
  slug: string;
  status: ResourceStatus;
  fields: ResourceFields;
  published_at: Date | null;
  created_at: Date;
  updated_at: Date;
};

const toRecord = (r: Row): ResourceRecord => ({
  id: r.id,
  slug: r.slug,
  status: r.status,
  fields: r.fields,
  publishedAt: r.published_at?.toISOString() ?? null,
  createdAt: r.created_at.toISOString(),
  updatedAt: r.updated_at.toISOString(),
});

const g = globalThis as unknown as { __libraryMigrated?: Promise<void> };

function createPostgresStore(url: string): ResourceStore {
  const sql = getSql(url);
  const json = (v: unknown) => sql.json(v as postgres.JSONValue);
  const termRows = (terms: Term[]) => sql(terms.map((t, position) => ({ ...t, position })), "kind", "id", "name", "description", "position");

  const ready = () =>
    (g.__libraryMigrated ??= (async () => {
      await sql`
        create table if not exists library_resources (
          id uuid primary key,
          slug text not null unique,
          status text not null default 'draft' check (status in ('draft', 'published')),
          fields jsonb not null,
          published_at timestamptz,
          created_at timestamptz not null default now(),
          updated_at timestamptz not null default now()
        )`;
      await sql`create index if not exists library_resources_live_idx on library_resources (published_at desc) where status = 'published'`;
      await sql`
        create table if not exists library_terms (
          kind text not null check (kind in ('category', 'collection')),
          id text not null,
          name text not null,
          description text not null default '',
          position integer not null default 0,
          primary key (kind, id)
        )`;
      const [{ n }] = await sql<{ n: number }[]>`select count(*)::int as n from library_terms`;
      if (!n) await sql`insert into library_terms ${termRows(DEFAULT_TERMS)} on conflict do nothing`;
      // One-off: "Books & Courses" duplicated the Book and Course types. Its entries cover the whole
      // pipeline, so they move to Compiler Fundamentals. Does nothing once the category is gone.
      await sql`
        with old as (
          delete from library_terms
          where kind = 'category' and id = 'books-courses' and name = 'Books & Courses'
            and exists (select 1 from library_terms where kind = 'category' and id = 'compiler-fundamentals')
          returning id
        )
        update library_resources set fields = jsonb_set(fields, '{category}', '"compiler-fundamentals"')
        where fields->>'category' in (select id from old)`;
    })().catch((e) => {
      g.__libraryMigrated = undefined;
      throw e;
    }));

  return {
    async list() {
      await ready();
      return (await sql<Row[]>`select * from library_resources order by updated_at desc, published_at desc`).map(toRecord);
    },
    async listPublished() {
      await ready();
      return (await sql<Row[]>`select * from library_resources where status = 'published' order by published_at desc`).map(toRecord);
    },
    async get(id) {
      await ready();
      const [row] = await sql<Row[]>`select * from library_resources where id = ${id}`;
      return row ? toRecord(row) : null;
    },
    async insert(records) {
      if (!records.length) return;
      await ready();
      await sql.begin(async (tx) => {
        for (const r of records)
          await tx`
            insert into library_resources (id, slug, status, fields, published_at, created_at, updated_at)
            values (${r.id}, ${r.slug}, ${r.status}, ${json(r.fields)}, ${r.publishedAt}, ${r.createdAt}, ${r.updatedAt})`;
      });
    },
    async update(id, p) {
      await ready();
      const [row] = await sql<Row[]>`
        update library_resources set
          slug = ${p.slug}, status = ${p.status}, fields = ${json(p.fields)}, published_at = ${p.publishedAt}, updated_at = now()
        where id = ${id} returning *`;
      if (!row) throw resourceNotFound();
      return toRecord(row);
    },
    async delete(id) {
      await ready();
      await sql`delete from library_resources where id = ${id}`;
    },
    async terms() {
      await ready();
      return [...(await sql<Term[]>`select id, kind, name, description from library_terms order by kind, position`)];
    },
    async saveTerms(kind, terms) {
      await ready();
      await sql.begin(async (tx) => {
        await tx`delete from library_terms where kind = ${kind}`;
        if (terms.length) await tx`insert into library_terms ${termRows(terms)}`;
      });
    },
  };
}

let store: ResourceStore | null = null;

export function getResourceStore(): ResourceStore {
  if (store) return store;
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (url) store = createPostgresStore(url);
  else if (process.env.VERCEL) throw new Error("DATABASE_URL is not configured. Add a Postgres database (e.g. Neon) to the Vercel project.");
  else store = createFsStore();
  return store;
}
