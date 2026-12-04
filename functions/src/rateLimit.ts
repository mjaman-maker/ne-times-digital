import { createHash } from "node:crypto";
import type { Firestore } from "firebase-admin/firestore";

export interface Bucket {
  count: number;
  windowStart: number; // ms
}

/** Pure decision: returns the next bucket state, or null when over the limit. */
export function nextBucket(
  current: Bucket | undefined,
  now: number,
  max: number,
  windowMs: number,
): Bucket | null {
  if (!current || now - current.windowStart >= windowMs) return { count: 1, windowStart: now };
  if (current.count >= max) return null;
  return { count: current.count + 1, windowStart: current.windowStart };
}

export function hashKey(...parts: string[]): string {
  return createHash("sha256").update(parts.join("|")).digest("hex").slice(0, 40);
}

/** Returns false when the caller (by IP + action) is over the limit. */
export async function allow(
  db: Firestore,
  action: string,
  ip: string,
  max: number,
  windowMs: number,
): Promise<boolean> {
  const ref = db.collection("rateLimits").doc(hashKey(action, ip));
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const next = nextBucket(snap.data() as Bucket | undefined, Date.now(), max, windowMs);
    if (!next) return false;
    tx.set(ref, { ...next, expiresAt: new Date(next.windowStart + windowMs) });
    return true;
  });
}

export function clientIp(
  headers: Record<string, string | string[] | undefined>,
  fallback = "",
): string {
  const fwd = headers["x-forwarded-for"];
  const first = (Array.isArray(fwd) ? fwd[0] : fwd)?.split(",")[0]?.trim();
  return first || fallback || "unknown";
}
