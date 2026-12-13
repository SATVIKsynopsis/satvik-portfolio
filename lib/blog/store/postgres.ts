import "server-only";
import postgres from "postgres";
import type { CommentRecord, EngagementCounts, FeedClientRow, MetricRow, PostFields, PostRecord, PostSummary, PublicPost, PublishedSnapshot } from "../types";
import { ConflictError, NotFoundError, type BlogStore } from "./types";

type Row = {
  id: string;
  version: number;
  draft: PostFields;
  published: PublishedSnapshot | null;
  published_at: Date | null;
  published_updated_at: Date | null;
  created_at: Date;
  updated_at: Date;
};

const iso = (d: Date | null) => (d ? d.toISOString() : null);

type CommentRow = {
  id: string;
  post_id: string;
  parent_id: string | null;
  name: string;
  email: string;
  website: string;
  body: string;
  status: CommentRecord["status"];
  is_author: boolean;
  ip_hash: string;
  created_at: Date;
};

const toComment = (r: CommentRow): CommentRecord => ({
  id: r.id,
  postId: r.post_id,
  parentId: r.parent_id,
  name: r.name,
  email: r.email,
  website: r.website,
  body: r.body,
  status: r.status,
  isAuthor: r.is_author,
  ipHash: r.ip_hash,
  createdAt: r.created_at.toISOString(),
});

const toRecord = (r: Row): PostRecord => ({
  id: r.id,
  version: r.version,
  draft: r.draft,
  published: r.published,
  publishedAt: iso(r.published_at),
  publishedUpdatedAt: iso(r.published_updated_at),
  createdAt: r.created_at.toISOString(),
  updatedAt: r.updated_at.toISOString(),
});

const toPublic = (r: Pick<Row, "id" | "published" | "published_at" | "published_updated_at">) => ({
  ...(r.published as PublishedSnapshot),
  id: r.id,
  publishedAt: r.published_at!.toISOString(),
  updatedAt: (r.published_updated_at ?? r.published_at)!.toISOString(),
});

// Reuse one pool across hot reloads and warm serverless invocations.
const g = globalThis as unknown as { __blogSql?: postgres.Sql; __blogMigrated?: Promise<void> };

/** The shared connection pool. Also used by the resource library (lib/resources/store.ts). */
export function getSql(url: string): postgres.Sql {
  const local = /localhost|127\.0\.0\.1/.test(url);
  return (g.__blogSql ??= postgres(url, {
    ssl: local ? false : "require",
    max: 3,
    idle_timeout: 20,
    prepare: !/pooler|pgbouncer|:6543/.test(url), // transaction poolers don't support prepared statements
  }));
}

export function createPostgresStore(url: string): BlogStore {
  const sql = getSql(url);

  const ready = () =>
    (g.__blogMigrated ??= (async () => {
      await sql`
        create table if not exists blog_posts (
          id uuid primary key,
          version integer not null default 1,
          draft jsonb not null,
          published jsonb,
          published_slug text unique,
          published_at timestamptz,
          published_updated_at timestamptz,
          created_at timestamptz not null default now(),
          updated_at timestamptz not null default now()
        )`;
      await sql`create index if not exists blog_posts_live_idx on blog_posts (published_at desc) where published is not null`;
      await sql`
        create table if not exists blog_post_stats (
          post_id uuid primary key references blog_posts(id) on delete cascade,
          views bigint not null default 0
        )`;
      await sql`
        create table if not exists blog_likes (
          post_id uuid not null references blog_posts(id) on delete cascade,
          visitor text not null,
          created_at timestamptz not null default now(),
          primary key (post_id, visitor)
        )`;
      await sql`
        create table if not exists blog_comments (
          id uuid primary key,
          post_id uuid not null references blog_posts(id) on delete cascade,
          parent_id uuid references blog_comments(id) on delete cascade,
          name text not null,
          email text not null default '',
          website text not null default '',
          body text not null,
          status text not null default 'pending',
          is_author boolean not null default false,
          ip_hash text not null default '',
          created_at timestamptz not null default now()
        )`;
      await sql`create index if not exists blog_comments_post_idx on blog_comments (post_id, created_at)`;
      await sql`create index if not exists blog_comments_status_idx on blog_comments (status, created_at desc)`;
      await sql`create index if not exists blog_comments_ip_idx on blog_comments (ip_hash, created_at desc)`;
      // Analytics. post_id is text ('' = site-wide), so no FK; delete() cleans up instead.
      await sql`
        create table if not exists blog_metrics (
          day date not null,
          post_id text not null default '',
          metric text not null,
          dim text not null default '',
          n bigint not null default 0,
          primary key (day, post_id, metric, dim)
        )`;
      await sql`create index if not exists blog_metrics_post_idx on blog_metrics (post_id)`;
      await sql`
        create table if not exists blog_feed_clients (
          day date not null,
          client text not null,
          agent text not null default '',
          subscribers integer not null default 0,
          hits integer not null default 1,
          primary key (day, client)
        )`;
    })().catch((e) => {
      g.__blogMigrated = undefined;
      throw e;
    }));

  const json = (v: unknown) => sql.json(v as postgres.JSONValue);

  return {
    async list() {
      await ready();
      const rows = await sql<Row[]>`select * from blog_posts order by updated_at desc`;
      return rows.map(toRecord);
    },

    async get(id) {
      await ready();
      const [row] = await sql<Row[]>`select * from blog_posts where id = ${id}`;
      return row ? toRecord(row) : null;
    },

    async create(fields) {
      await ready();
      const [row] = await sql<Row[]>`
        insert into blog_posts (id, draft) values (${crypto.randomUUID()}, ${json(fields)}) returning *`;
      return toRecord(row);
    },

    async saveDraft(id, fields, expectedVersion) {
      await ready();
      const rows =
        expectedVersion == null
          ? await sql<Row[]>`
              update blog_posts set draft = ${json(fields)}, version = version + 1, updated_at = now()
              where id = ${id} returning *`
          : await sql<Row[]>`
              update blog_posts set draft = ${json(fields)}, version = version + 1, updated_at = now()
              where id = ${id} and version = ${expectedVersion} returning *`;
      if (rows[0]) return toRecord(rows[0]);
      const current = await this.get(id);
      if (!current) throw new NotFoundError();
      throw new ConflictError(current);
    },

    async setPublished(id, snapshot, publishedAt) {
      await ready();
      const [row] = snapshot
        ? await sql<Row[]>`
            update blog_posts set
              published = ${json(snapshot)},
              published_slug = ${snapshot.slug},
              published_at = ${publishedAt},
              published_updated_at = now()
            where id = ${id} returning *`
        : await sql<Row[]>`
            update blog_posts set published = null, published_slug = null, published_at = null,
              published_updated_at = null
            where id = ${id} returning *`;
      if (!row) throw new NotFoundError();
      return toRecord(row);
    },

    async delete(id) {
      await ready();
      await sql`delete from blog_posts where id = ${id}`;
      await sql`delete from blog_metrics where post_id = ${id}`;
    },

    async slugTaken(slug, exceptId) {
      await ready();
      const rows = await sql`
        select 1 from blog_posts
        where (published_slug = ${slug} or draft->>'slug' = ${slug})
          and id <> ${exceptId ?? "00000000-0000-0000-0000-000000000000"}
        limit 1`;
      return rows.length > 0;
    },

    async listPublished() {
      await ready();
      const rows = await sql<Row[]>`
        select id, published - 'content' as published, published_at, published_updated_at
        from blog_posts
        where published is not null and published_at <= now()
        order by published_at desc`;
      return rows.map(toPublic) as PostSummary[];
    },

    async getPublishedBySlug(slug) {
      await ready();
      const [row] = await sql<Row[]>`
        select id, published, published_at, published_updated_at from blog_posts
        where published_slug = ${slug} and published is not null and published_at <= now()`;
      return row ? (toPublic(row) as PublicPost) : null;
    },

    // ---------------- engagement ----------------

    async addView(postId) {
      await ready();
      const [row] = await sql<{ views: string }[]>`
        insert into blog_post_stats (post_id, views) values (${postId}, 1)
        on conflict (post_id) do update set views = blog_post_stats.views + 1
        returning views`;
      return Number(row.views);
    },

    async setLike(postId, visitor, liked) {
      await ready();
      if (liked) await sql`insert into blog_likes (post_id, visitor) values (${postId}, ${visitor}) on conflict do nothing`;
      else await sql`delete from blog_likes where post_id = ${postId} and visitor = ${visitor}`;
      const [row] = await sql<{ n: number }[]>`select count(*)::int as n from blog_likes where post_id = ${postId}`;
      return row.n;
    },

    async getCounts(postId, visitor) {
      await ready();
      const [row] = await sql<{ views: string | null; likes: number; liked: boolean }[]>`
        select
          (select views from blog_post_stats where post_id = ${postId}) as views,
          (select count(*)::int from blog_likes where post_id = ${postId}) as likes,
          exists(select 1 from blog_likes where post_id = ${postId} and visitor = ${visitor ?? ""}) as liked`;
      return { views: Number(row.views ?? 0), likes: row.likes, liked: !!visitor && row.liked };
    },

    async countsByPost() {
      await ready();
      const rows = await sql<{ id: string; views: string | null; likes: number; comments: number; pending: number }[]>`
        select p.id, s.views,
          (select count(*)::int from blog_likes l where l.post_id = p.id) as likes,
          (select count(*)::int from blog_comments c where c.post_id = p.id and c.status = 'approved') as comments,
          (select count(*)::int from blog_comments c where c.post_id = p.id and c.status <> 'approved') as pending
        from blog_posts p left join blog_post_stats s on s.post_id = p.id`;
      const out: Record<string, EngagementCounts> = {};
      for (const r of rows) out[r.id] = { views: Number(r.views ?? 0), likes: r.likes, comments: r.comments, pending: r.pending };
      return out;
    },

    async listComments({ postId, status }) {
      await ready();
      const rows = await sql<CommentRow[]>`
        select * from blog_comments
        where ${postId ? sql`post_id = ${postId}` : sql`true`}
          and ${status ? sql`status = ${status}` : sql`true`}
        order by created_at ${postId ? sql`asc` : sql`desc`}
        limit 1000`;
      return rows.map(toComment);
    },

    async getComment(id) {
      await ready();
      const [row] = await sql<CommentRow[]>`select * from blog_comments where id = ${id}`;
      return row ? toComment(row) : null;
    },

    async createComment(c) {
      await ready();
      const [row] = await sql<CommentRow[]>`
        insert into blog_comments (id, post_id, parent_id, name, email, website, body, status, is_author, ip_hash, created_at)
        values (${c.id}, ${c.postId}, ${c.parentId}, ${c.name}, ${c.email}, ${c.website}, ${c.body}, ${c.status}, ${c.isAuthor}, ${c.ipHash}, ${c.createdAt})
        returning *`;
      return toComment(row);
    },

    async setCommentStatus(id, status) {
      await ready();
      const [row] = await sql<CommentRow[]>`update blog_comments set status = ${status} where id = ${id} returning *`;
      if (!row) throw new NotFoundError();
      return toComment(row);
    },

    async deleteComment(id) {
      await ready();
      await sql`delete from blog_comments where id = ${id}`;
    },

    async countCommentsSince(ipHash, sinceIso) {
      await ready();
      const [row] = await sql<{ n: number }[]>`
        select count(*)::int as n from blog_comments where ip_hash = ${ipHash} and created_at >= ${sinceIso}`;
      return row.n;
    },

    // ---------------- analytics ----------------

    async bumpMetrics(day, bumps) {
      if (!bumps.length) return;
      await ready();
      // Merge duplicates first: one INSERT can't touch the same conflict row twice.
      const merged = new Map<string, { day: string; post_id: string; metric: string; dim: string; n: number }>();
      for (const b of bumps) {
        const row = { day, post_id: b.postId, metric: b.metric, dim: (b.dim ?? "").slice(0, 120), n: b.n ?? 1 };
        const k = `${row.post_id}|${row.metric}|${row.dim}`;
        const prev = merged.get(k);
        if (prev) prev.n += row.n;
        else merged.set(k, row);
      }
      await sql`
        insert into blog_metrics ${sql([...merged.values()], "day", "post_id", "metric", "dim", "n")}
        on conflict (day, post_id, metric, dim) do update set n = blog_metrics.n + excluded.n`;
    },

    async metrics(fromDay) {
      await ready();
      const rows = await sql<{ day: string; post_id: string; metric: string; dim: string; n: string }[]>`
        select to_char(day, 'YYYY-MM-DD') as day, post_id, metric, dim, n from blog_metrics
        where ${fromDay ? sql`day >= ${fromDay}` : sql`true`}`;
      return rows.map((r): MetricRow => ({ day: r.day, postId: r.post_id, metric: r.metric, dim: r.dim, n: Number(r.n) }));
    },

    async recordFeedFetch(day, client, agent, subscribers) {
      await ready();
      await sql`
        insert into blog_feed_clients (day, client, agent, subscribers) values (${day}, ${client}, ${agent.slice(0, 80)}, ${subscribers})
        on conflict (day, client) do update set
          hits = blog_feed_clients.hits + 1,
          subscribers = greatest(blog_feed_clients.subscribers, excluded.subscribers)`;
    },

    async feedClients(fromDay) {
      await ready();
      const rows = await sql<{ day: string; client: string; agent: string; subscribers: number; hits: number }[]>`
        select to_char(day, 'YYYY-MM-DD') as day, client, agent, subscribers, hits from blog_feed_clients
        where ${fromDay ? sql`day >= ${fromDay}` : sql`true`}`;
      return rows.map((r): FeedClientRow => ({ ...r }));
    },
  };
}
