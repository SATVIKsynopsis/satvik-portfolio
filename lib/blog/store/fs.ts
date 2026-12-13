import "server-only";
import { promises as fs } from "fs";
import path from "path";
import type { CommentRecord, EngagementCounts, FeedClientRow, MetricRow, PostRecord, PostSummary, PublicPost } from "../types";
import { ConflictError, NotFoundError, type BlogStore } from "./types";

/**
 * Local development store: one JSON file under .blog-data/. Not for production
 * (serverless filesystems are ephemeral) - getStore() refuses to use it there.
 */
export const LOCAL_DATA_DIR = path.join(process.cwd(), ".blog-data");
const FILE = path.join(LOCAL_DATA_DIR, "posts.json");

const ENGAGEMENT_FILE = path.join(LOCAL_DATA_DIR, "engagement.json");

type EngagementData = {
  views: Record<string, number>;
  likes: Record<string, string[]>;
  comments: CommentRecord[];
  metrics?: MetricRow[];
  feed?: FeedClientRow[];
};
const emptyEngagement = (): EngagementData => ({ views: {}, likes: {}, comments: [], metrics: [], feed: [] });

export async function readJson<T>(file: string, fallback: () => T): Promise<T> {
  try {
    return JSON.parse(await fs.readFile(file, "utf8")) as T;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return fallback();
    throw e;
  }
}

async function writeJson(file: string, data: unknown) {
  await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2));
  await fs.rename(tmp, file); // atomic replace: a crash never leaves a half-written file
}

// One queue for all files keeps cross-file updates (e.g. deleting a post's comments) ordered.
let queue: Promise<unknown> = Promise.resolve();

/** Serialises read-modify-write cycles so concurrent saves can't clobber each other. */
export function mutateFile<D, T>(file: string, fallback: () => D, fn: (data: D) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const data = await readJson(file, fallback);
    const result = await fn(data);
    await writeJson(file, data);
    return result;
  });
  queue = run.catch(() => {});
  return run;
}

const readAll = () => readJson<PostRecord[]>(FILE, () => []);
const mutate = <T>(fn: (posts: PostRecord[]) => T | Promise<T>) => mutateFile(FILE, () => [] as PostRecord[], fn);
const readEngagement = () => readJson<EngagementData>(ENGAGEMENT_FILE, emptyEngagement);
const mutateEngagement = <T>(fn: (d: EngagementData) => T | Promise<T>) => mutateFile(ENGAGEMENT_FILE, emptyEngagement, fn);

const isLive = (p: PostRecord, now: number) => p.published && p.publishedAt && Date.parse(p.publishedAt) <= now;

const toPublic = (p: PostRecord): PublicPost => ({
  ...p.published!,
  id: p.id,
  publishedAt: p.publishedAt!,
  updatedAt: p.publishedUpdatedAt ?? p.publishedAt!,
});

export function createFsStore(): BlogStore {
  const find = (posts: PostRecord[], id: string) => {
    const p = posts.find((x) => x.id === id);
    if (!p) throw new NotFoundError();
    return p;
  };

  return {
    async list() {
      return (await readAll()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async get(id) {
      return (await readAll()).find((p) => p.id === id) ?? null;
    },
    create(fields) {
      return mutate((posts) => {
        const now = new Date().toISOString();
        const rec: PostRecord = {
          id: crypto.randomUUID(),
          version: 1,
          draft: fields,
          published: null,
          publishedAt: null,
          publishedUpdatedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        posts.push(rec);
        return rec;
      });
    },
    saveDraft(id, fields, expectedVersion) {
      return mutate((posts) => {
        const p = find(posts, id);
        if (expectedVersion != null && p.version !== expectedVersion) throw new ConflictError(structuredClone(p));
        p.draft = fields;
        p.version++;
        p.updatedAt = new Date().toISOString();
        return structuredClone(p);
      });
    },
    setPublished(id, snapshot, publishedAt) {
      return mutate((posts) => {
        const p = find(posts, id);
        p.published = snapshot;
        p.publishedAt = snapshot ? publishedAt : null;
        p.publishedUpdatedAt = snapshot ? new Date().toISOString() : null;
        return structuredClone(p);
      });
    },
    async delete(id) {
      await mutate((posts) => {
        const i = posts.findIndex((p) => p.id === id);
        if (i >= 0) posts.splice(i, 1);
      });
      await mutateEngagement((d) => {
        delete d.views[id];
        delete d.likes[id];
        d.comments = d.comments.filter((c) => c.postId !== id);
        d.metrics = (d.metrics ?? []).filter((m) => m.postId !== id);
      });
    },
    async slugTaken(slug, exceptId) {
      return (await readAll()).some((p) => p.id !== exceptId && (p.draft.slug === slug || p.published?.slug === slug));
    },
    async listPublished() {
      const now = Date.now();
      return (await readAll())
        .filter((p) => isLive(p, now))
        .map((p) => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { content, ...rest } = toPublic(p);
          return rest as PostSummary;
        })
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    },
    async getPublishedBySlug(slug) {
      const now = Date.now();
      const p = (await readAll()).find((x) => x.published?.slug === slug && isLive(x, now));
      return p ? toPublic(p) : null;
    },

    // ---------------- engagement ----------------
    addView(postId) {
      return mutateEngagement((d) => (d.views[postId] = (d.views[postId] ?? 0) + 1));
    },
    setLike(postId, visitor, liked) {
      return mutateEngagement((d) => {
        const set = new Set(d.likes[postId] ?? []);
        if (liked) set.add(visitor);
        else set.delete(visitor);
        d.likes[postId] = [...set];
        return set.size;
      });
    },
    async getCounts(postId, visitor) {
      const d = await readEngagement();
      const likes = d.likes[postId] ?? [];
      return { views: d.views[postId] ?? 0, likes: likes.length, liked: !!visitor && likes.includes(visitor) };
    },
    async countsByPost() {
      const [posts, d] = await Promise.all([readAll(), readEngagement()]);
      const out: Record<string, EngagementCounts> = {};
      for (const p of posts) {
        const cs = d.comments.filter((c) => c.postId === p.id);
        out[p.id] = {
          views: d.views[p.id] ?? 0,
          likes: d.likes[p.id]?.length ?? 0,
          comments: cs.filter((c) => c.status === "approved").length,
          pending: cs.filter((c) => c.status !== "approved").length,
        };
      }
      return out;
    },
    async listComments({ postId, status }) {
      const d = await readEngagement();
      const list = d.comments.filter((c) => (!postId || c.postId === postId) && (!status || c.status === status));
      return list.sort((a, b) => (postId ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt))).slice(0, 1000);
    },
    async getComment(id) {
      return (await readEngagement()).comments.find((c) => c.id === id) ?? null;
    },
    createComment(c) {
      return mutateEngagement((d) => {
        d.comments.push(c);
        return c;
      });
    },
    setCommentStatus(id, status) {
      return mutateEngagement((d) => {
        const c = d.comments.find((x) => x.id === id);
        if (!c) throw new NotFoundError();
        c.status = status;
        return { ...c };
      });
    },
    async deleteComment(id) {
      await mutateEngagement((d) => {
        d.comments = d.comments.filter((c) => c.id !== id && c.parentId !== id);
      });
    },
    async countCommentsSince(ipHash, sinceIso) {
      return (await readEngagement()).comments.filter((c) => c.ipHash === ipHash && c.createdAt >= sinceIso).length;
    },

    // ---------------- analytics ----------------
    async bumpMetrics(day, bumps) {
      if (!bumps.length) return;
      await mutateEngagement((d) => {
        const rows = (d.metrics ??= []);
        for (const b of bumps) {
          const dim = (b.dim ?? "").slice(0, 120);
          const row = rows.find((r) => r.day === day && r.postId === b.postId && r.metric === b.metric && r.dim === dim);
          if (row) row.n += b.n ?? 1;
          else rows.push({ day, postId: b.postId, metric: b.metric, dim, n: b.n ?? 1 });
        }
      });
    },
    async metrics(fromDay) {
      return ((await readEngagement()).metrics ?? []).filter((r) => r.day >= fromDay);
    },
    async recordFeedFetch(day, client, agent, subscribers) {
      await mutateEngagement((d) => {
        const rows = (d.feed ??= []);
        const row = rows.find((r) => r.day === day && r.client === client);
        if (row) {
          row.hits++;
          row.subscribers = Math.max(row.subscribers, subscribers);
        } else rows.push({ day, client, agent: agent.slice(0, 80), subscribers, hits: 1 });
      });
    },
    async feedClients(fromDay) {
      return ((await readEngagement()).feed ?? []).filter((r) => r.day >= fromDay);
    },
  };
}
