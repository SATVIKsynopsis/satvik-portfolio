import "server-only";
import { createFsStore } from "./fs";
import { createPostgresStore } from "./postgres";
import type { BlogStore } from "./types";

export * from "./types";

let store: BlogStore | null = null;

export const storageMode = () => (process.env.DATABASE_URL || process.env.POSTGRES_URL ? "postgres" : "local");

export function getStore(): BlogStore {
  if (store) return store;
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (url) store = createPostgresStore(url);
  else if (process.env.VERCEL) {
    throw new Error("DATABASE_URL is not configured. Add a Postgres database (e.g. Neon) to the Vercel project.");
  } else store = createFsStore();
  return store;
}
