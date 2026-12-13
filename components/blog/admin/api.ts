"use client";

import type { AdminPostRow, PostFields, PostRecord } from "@/lib/blog/types";
import type { ResourceFields, ResourceRecord, ResourceStatus, Term, TermKind } from "@/lib/resources/types";

export class ApiError extends Error {
  constructor(public status: number, message: string, public data: Record<string, unknown> = {}) {
    super(message);
  }
}

async function call<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/blog/admin${path}`, {
      method: init.method ?? "GET",
      headers: init.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "You appear to be offline");
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    window.location.href = `/blog/admin/login?next=${encodeURIComponent(location.pathname)}`;
  }
  if (!res.ok) throw new ApiError(res.status, data.error || `Request failed (${res.status})`, data);
  return data as T;
}

export const adminApi = {
  list: () => call<{ posts: AdminPostRow[] }>("/posts"),
  create: (fields?: Partial<PostFields>) => call<{ post: PostRecord }>("/posts", { method: "POST", body: { fields } }),
  get: (id: string) => call<{ post: PostRecord }>(`/posts/${id}`),
  save: (id: string, fields: PostFields, version?: number) =>
    call<{ post: PostRecord; warnings: Record<string, string> }>(`/posts/${id}`, { method: "PATCH", body: { fields, version } }),
  remove: (id: string) => call<{ ok: true }>(`/posts/${id}`, { method: "DELETE" }),
  publish: (id: string, publishedAt?: string) => call<{ post: PostRecord }>(`/posts/${id}/publish`, { method: "POST", body: { publishedAt } }),
  unpublish: (id: string) => call<{ post: PostRecord }>(`/posts/${id}/unpublish`, { method: "POST", body: {} }),
  duplicate: (id: string) => call<{ post: PostRecord }>(`/posts/${id}/duplicate`, { method: "POST", body: {} }),
};

export const resourceApi = {
  create: (fields: ResourceFields, status: ResourceStatus) => call<{ resource: ResourceRecord }>("/resources", { method: "POST", body: { fields, status } }),
  update: (id: string, patch: { fields?: ResourceFields; status?: ResourceStatus }) =>
    call<{ resource: ResourceRecord }>(`/resources/${id}`, { method: "PATCH", body: patch }),
  remove: (id: string) => call<{ ok: true }>(`/resources/${id}`, { method: "DELETE" }),
  saveTerms: (kind: TermKind, terms: { id?: string; name: string; description: string }[]) =>
    call<{ terms: Term[] }>("/resources/terms", { method: "PUT", body: { kind, terms } }),
  importStarter: (status: ResourceStatus) => call<{ added: number }>("/resources/starter", { method: "POST", body: { status } }),
};
