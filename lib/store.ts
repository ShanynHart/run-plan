import { Redis } from "@upstash/redis";

// Upstash Redis on Vercel (KV_REST_API_*); falls back to memory for local dev.
const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;

const g = globalThis as unknown as { __coachMem?: Map<string, unknown> };
const mem = (g.__coachMem ??= new Map<string, unknown>());

export const hasPersistentStore = redis !== null;

export async function get<T>(key: string): Promise<T | null> {
  if (redis) return (await redis.get<T>(key)) ?? null;
  return (mem.get(key) as T) ?? null;
}

export async function set(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
  if (redis) {
    if (ttlSeconds) await redis.set(key, value, { ex: ttlSeconds });
    else await redis.set(key, value);
    return;
  }
  mem.set(key, value);
  if (ttlSeconds) setTimeout(() => mem.delete(key), ttlSeconds * 1000).unref?.();
}

export async function del(key: string): Promise<void> {
  if (redis) await redis.del(key);
  else mem.delete(key);
}
