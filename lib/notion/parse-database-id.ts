/** Normalize a 32-char hex string to UUID form. */
function hexToUuid(hex: string): string {
    const h = hex.replace(/-/g, "").toLowerCase();
    if (h.length !== 32 || !/^[0-9a-f]+$/.test(h)) return hex;
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/**
 * Extract the Notion *database* ID from a pasted value.
 * Uses the path segment (not ?v= view id). Accepts full URLs or raw UUIDs.
 */
export function parseNotionDatabaseId(input: string): string {
    const raw = input.trim();
    if (!raw) return "";

    try {
        const url = new URL(raw.includes("://") ? raw : `https://notion.so/${raw.replace(/^\//, "")}`);
        const parts = url.pathname.replace(/^\/+/, "").split("/").filter(Boolean);
        for (let i = parts.length - 1; i >= 0; i--) {
            const compact = parts[i].split("?")[0].replace(/-/g, "");
            if (/^[0-9a-f]{32}$/i.test(compact)) {
                return hexToUuid(compact);
            }
        }
    } catch {
        /* not a URL */
    }

    const uuidMatch = raw.match(
        /([0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12})/i
    );
    if (uuidMatch) {
        return hexToUuid(uuidMatch[1]);
    }

    const compact = raw.replace(/-/g, "");
    if (/^[0-9a-f]{32}$/i.test(compact)) {
        return hexToUuid(compact);
    }

    return raw;
}

/** True if `a` and `b` are the same Notion ID (ignoring dashes/case). */
export function notionIdsEqual(a: string, b: string): boolean {
    return a.replace(/-/g, "").toLowerCase() === b.replace(/-/g, "").toLowerCase();
}
