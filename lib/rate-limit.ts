// In-memory fixed-window rate limiter. Fine for a single self-hosted server;
// limits reset on restart and aren't shared between multiple instances.

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();
let lastSweep = 0;

function sweep(now: number) {
    if (now - lastSweep < 60_000) return;
    lastSweep = now;
    for (const [key, b] of buckets) if (b.resetAt <= now) buckets.delete(key);
}

/** Counts one hit for `key`. Returns ok=false once `max` hits happen inside `windowMs`. */
export function rateLimit(key: string, max: number, windowMs: number) {
    const now = Date.now();
    sweep(now);
    const bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
        buckets.set(key, { count: 1, resetAt: now + windowMs });
        return { ok: true, retryAfterSec: 0 };
    }
    bucket.count++;
    return { ok: bucket.count <= max, retryAfterSec: Math.ceil((bucket.resetAt - now) / 1000) };
}

/** Is `key` currently over its limit, without counting a new hit? */
export function isLimited(key: string, max: number) {
    const b = buckets.get(key);
    return !!b && b.resetAt > Date.now() && b.count >= max;
}

export function resetLimit(key: string) {
    buckets.delete(key);
}

/**
 * Best-effort client IP from proxy headers. A client can fake these unless a
 * reverse proxy (nginx, Caddy, Cloudflare) overwrites them — so per-IP limits are
 * always paired with limits that can't be dodged that way (per account, site-wide).
 */
export function clientIp(headers: Headers): string {
    const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    return (forwarded || headers.get("x-real-ip")?.trim() || "unknown").slice(0, 64);
}
