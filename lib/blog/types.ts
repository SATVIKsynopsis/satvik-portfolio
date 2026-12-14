import type { JSONContent } from "@tiptap/core";

export type { JSONContent };

export type CoverImage = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
};

/** Everything the author edits. Stored as the draft and copied into the published snapshot. */
export type PostFields = {
  title: string;
  slug: string;
  subtitle: string;
  description: string;
  coverImage: CoverImage | null;
  category: string;
  tags: string[];
  author: string;
  seoTitle: string;
  seoDescription: string;
  canonicalUrl: string;
  featured: boolean;
  content: JSONContent;
};

export type PostStats = {
  wordCount: number;
  readingMinutes: number;
};

/** Frozen copy of a post at publish time. Public pages only ever read this. */
export type PublishedSnapshot = PostFields &
  PostStats & {
    /** Lower-cased plain text used for search. */
    searchText: string;
  };

export type PostStatus = "draft" | "scheduled" | "published";

export type PostRecord = {
  id: string;
  version: number;
  draft: PostFields;
  published: PublishedSnapshot | null;
  /** When the post goes (or went) live. A future value means scheduled. */
  publishedAt: string | null;
  /** Last time the published snapshot changed. */
  publishedUpdatedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

/** A live article as served to readers. */
export type PublicPost = PublishedSnapshot & {
  id: string;
  publishedAt: string;
  updatedAt: string;
};

export type PostSummary = Omit<PublicPost, "content">;

/** Row shown in the admin dashboard. */
export type AdminPostRow = {
  id: string;
  title: string;
  slug: string;
  category: string;
  tags: string[];
  status: PostStatus;
  hasUnpublishedChanges: boolean;
  publishedAt: string | null;
  updatedAt: string;
  createdAt: string;
  wordCount: number;
};

// ---------------- Engagement ----------------

export type CommentStatus = "pending" | "approved" | "spam";

export type CommentRecord = {
  id: string;
  postId: string;
  /** Replies are one level deep: parentId always points at a top-level comment. */
  parentId: string | null;
  name: string;
  /** Private: shown to the admin only. */
  email: string;
  website: string;
  body: string;
  status: CommentStatus;
  isAuthor: boolean;
  /** Salted hash of the commenter's IP, for rate limiting. Never exposed. */
  ipHash: string;
  createdAt: string;
};

export type PublicComment = Pick<CommentRecord, "id" | "parentId" | "name" | "website" | "body" | "isAuthor" | "createdAt">;

/** `pending` = comments not visible on the article (auto-held spam or hidden), i.e. worth a look. */
export type EngagementCounts = { views: number; likes: number; comments: number; pending: number };

export type Engagement = { views: number; likes: number; liked: boolean; comments: PublicComment[] };

// ---- Analytics ----
/** One daily counter. `postId` "" = site-wide; `dim` breaks a metric down (referrer host, country…). */
export type MetricRow = { day: string; postId: string; metric: string; dim: string; n: number };
/** Metrics of the /resources library share the table but never count towards articles. */
export const LIBRARY_PREFIX = "lib_";
export type MetricBump = { postId: string; metric: string; dim?: string; n?: number };
/** One RSS client seen on one day. Aggregators (Feedly…) report how many readers they fetch for. */
export type FeedClientRow = { day: string; client: string; agent: string; subscribers: number; hits: number };
