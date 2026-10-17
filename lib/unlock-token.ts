import { createHmac, timingSafeEqual } from "node:crypto";

// Proof that a reader entered a locked post's password. The cookie holds an
// HMAC of the slug + the post's current password hash, so it can't be forged
// by hand, and changing the password invalidates earlier unlocks.

export const unlockCookieName = (slug: string) => `unlocked_${slug}`;
export const UNLOCK_MAX_AGE = 60 * 60 * 24; // 1 day

function secret() {
    const value = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
    if (!value) throw new Error("AUTH_SECRET is not set");
    return value;
}

export function unlockToken(slug: string, passwordHash: string) {
    return createHmac("sha256", secret()).update(`unlock:${slug}:${passwordHash}`).digest("base64url");
}

export function isValidUnlock(cookieValue: string | undefined, slug: string, passwordHash: string | null) {
    if (!cookieValue || !passwordHash) return false;
    const expected = Buffer.from(unlockToken(slug, passwordHash));
    const given = Buffer.from(cookieValue);
    return given.length === expected.length && timingSafeEqual(given, expected);
}
