import type { CommentRecord, CommentStatus, EngagementCounts, FeedClientRow, MetricBump, MetricRow, PostFields, PostRecord, PostSummary, PublicPost, PublishedSnapshot } from "../types";

export class ConflictError extends Error {
  constructor(public current: PostRecord) {
    super("This article was changed elsewhere (another tab or device).");
  }
}

export class NotFoundError extends Error {
  constructor() {
    super("Article not found");
  }
}

export interface BlogStore {
  /** All posts, newest first. Admin only. */
  list(): Promise<PostRecord[]>;
  get(id: string): Promise<PostRecord | null>;
  create(fields: PostFields): Promise<PostRecord>;
  /** Saves the draft. Throws ConflictError if `expectedVersion` is given and stale. */
  saveDraft(id: string, fields: PostFields, expectedVersion?: number): Promise<PostRecord>;
  /** Sets (or clears, with null) the public snapshot. Does not bump `version`, which tracks draft edits only. */
  setPublished(id: string, snapshot: PublishedSnapshot | null, publishedAt: string | null): Promise<PostRecord>;
  delete(id: string): Promise<void>;
  /** True if another post already uses this slug as its draft or live slug. */
  slugTaken(slug: string, exceptId?: string): Promise<boolean>;

  /** Live posts (publishedAt <= now), newest first, without content. */
  listPublished(): Promise<PostSummary[]>;
  getPublishedBySlug(slug: string): Promise<PublicPost | null>;

  // ---- Engagement ----
  /** Adds one view and returns the new total. */
  addView(postId: string): Promise<number>;
  /** Sets whether `visitor` (an opaque hash) likes the post; returns the new like count. */
  setLike(postId: string, visitor: string, liked: boolean): Promise<number>;
  getCounts(postId: string, visitor: string | null): Promise<{ views: number; likes: number; liked: boolean }>;
  /** Per-post counts for the admin dashboard. */
  countsByPost(): Promise<Record<string, EngagementCounts>>;

  listComments(filter: { postId?: string; status?: CommentStatus }): Promise<CommentRecord[]>;
  getComment(id: string): Promise<CommentRecord | null>;
  createComment(comment: CommentRecord): Promise<CommentRecord>;
  setCommentStatus(id: string, status: CommentStatus): Promise<CommentRecord>;
  /** Deletes the comment and its replies. */
  deleteComment(id: string): Promise<void>;
  /** Comments from this IP hash since the given time (for rate limiting). */
  countCommentsSince(ipHash: string, sinceIso: string): Promise<number>;

  // ---- Analytics (daily counters; `day` is YYYY-MM-DD in the blog's time zone) ----
  bumpMetrics(day: string, bumps: MetricBump[]): Promise<void>;
  /** Counters from `fromDay` (inclusive, "" = everything) onwards. */
  metrics(fromDay: string): Promise<MetricRow[]>;
  recordFeedFetch(day: string, client: string, agent: string, subscribers: number): Promise<void>;
  feedClients(fromDay: string): Promise<FeedClientRow[]>;
}
