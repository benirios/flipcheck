import { Redis } from "@upstash/redis";
import { createHash } from "crypto";

const TTL_SECONDS = 6 * 60 * 60; // 6 hours

function getRedis(): Redis | null {
  if (
    !process.env.UPSTASH_REDIS_REST_URL ||
    !process.env.UPSTASH_REDIS_REST_TOKEN
  ) {
    return null;
  }
  return new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });
}

export function makeCacheKey(itemType: string, grade: string): string {
  const normalized = `${itemType.toLowerCase().trim().replace(/\s+/g, " ")}:${grade}`;
  return `pricing:${createHash("md5").update(normalized).digest("hex")}`;
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const redis = getRedis();
  if (!redis) return null;
  try {
    return await redis.get<T>(key);
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, value: unknown): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.set(key, value, { ex: TTL_SECONDS });
  } catch {
    // Non-fatal — API still works without cache
  }
}
