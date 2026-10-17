import { prisma } from "@/lib/prisma";
import { boxName } from "@/lib/box-intel";
import { logActivity } from "@/lib/logger";

// Asks HackTheBox whether each ACTIVE machine we've written up has retired; if
// so, marks its writeups RETIRED and unlocks them.
//
// Needs an HTB App Token (Profile → Account Settings → App Tokens) in HTB_API_TOKEN.
const HTB_API = "https://labs.hackthebox.com/api/v4";

export function htbConfigured() {
    return !!process.env.HTB_API_TOKEN;
}

async function isRetiredOnHtb(name: string): Promise<boolean | null> {
    const res = await fetch(`${HTB_API}/machine/profile/${encodeURIComponent(name)}`, {
        headers: {
            Authorization: `Bearer ${process.env.HTB_API_TOKEN}`,
            Accept: "application/json",
            "User-Agent": "7r00t-blog/1.0 (retirement check)",
        },
        signal: AbortSignal.timeout(15_000),
    });
    if (res.status === 404) return null; // not an HTB machine name (or renamed)
    if (res.status === 401 || res.status === 403) throw new Error("HTB rejected the API token (401/403) — create a new App Token.");
    if (!res.ok) throw new Error(`HTB API returned ${res.status} for ${name}`);
    const data = await res.json();
    const info = data?.info ?? data?.data ?? data;
    if (info?.retired === undefined) throw new Error(`Unexpected HTB response for ${name}`);
    return Boolean(Number(info.retired)) || info.retired === true;
}

export async function checkHtbRetirements() {
    if (!htbConfigured()) {
        return { summary: "Skipped — set HTB_API_TOKEN to enable.", skipped: true as const };
    }

    const active = await prisma.post.findMany({
        where: { type: "WRITEUP", htbStatus: "ACTIVE" },
        select: { id: true, title: true, slug: true },
    });

    // Several posts can cover one box (locked + public copies); ask HTB once per box.
    const byBox = new Map<string, typeof active>();
    for (const post of active) {
        const name = boxName(post.title).split(/\s+/)[0];
        if (!name) continue;
        byBox.set(name, [...(byBox.get(name) ?? []), post]);
    }

    const retired: string[] = [];
    const unknown: string[] = [];
    const errors: string[] = [];

    for (const [name, posts] of byBox) {
        try {
            const isRetired = await isRetiredOnHtb(name);
            if (isRetired === null) {
                unknown.push(name);
            } else if (isRetired) {
                await prisma.post.updateMany({
                    where: { id: { in: posts.map((p) => p.id) } },
                    data: { htbStatus: "RETIRED", isLocked: false },
                });
                retired.push(name);
                await logActivity("AUTO_RETIRE", `${name} retired on HackTheBox — unlocked ${posts.map((p) => p.slug).join(", ")}`);
            }
        } catch (err) {
            errors.push(err instanceof Error ? err.message : String(err));
            if (errors.at(-1)?.includes("401/403")) break; // bad token: stop hammering
        }
        await new Promise((r) => setTimeout(r, 1_000)); // be polite to the API
    }

    const parts = [`Checked ${byBox.size} active box${byBox.size === 1 ? "" : "es"}`];
    if (retired.length) parts.push(`unlocked ${retired.join(", ")}`);
    if (unknown.length) parts.push(`not found on HTB: ${unknown.join(", ")}`);
    if (errors.length) throw new Error(`${parts.join("; ")}. Errors: ${errors.join(" | ")}`);
    return { summary: `${parts.join("; ")}.`, retired };
}
