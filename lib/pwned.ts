import { prisma } from "@/lib/prisma";
import { DEFAULT_CONFIG } from "@/lib/default-config";
import { deriveBoxIntel, type BoxIntel } from "@/lib/box-intel";
import { isEffectivelyLocked } from "@/lib/post-types";

export type PwnedBox = BoxIntel & {
    slug: string;
    title: string;
    date: Date;
    isLocked: boolean;
};

// One entry per machine: some boxes have several published posts (re-imports,
// locked + unlocked copies), so keep the unlocked one, then the newest.
export async function getPwnedBoxes(): Promise<PwnedBox[]> {
    const posts = await prisma.post.findMany({
        where: { status: "PUBLISHED", type: "WRITEUP" },
        select: {
            slug: true, title: true, content: true, createdAt: true, isLocked: true,
            platform: true, htbSeason: true, htbStatus: true,
            tags: { select: { tag: { select: { name: true } } } },
        },
    });

    const byName = new Map<string, PwnedBox>();
    for (const post of posts) {
        const locked = isEffectivelyLocked({ ...post, type: "WRITEUP" });
        const intel = deriveBoxIntel(post, { includeContent: false, hideSensitive: locked });
        const box: PwnedBox = { ...intel, slug: post.slug, title: post.title.trim(), date: new Date(post.createdAt), isLocked: locked };
        const key = intel.name.toLowerCase();
        const existing = byName.get(key);
        if (!existing) {
            byName.set(key, box);
            continue;
        }
        const better =
            existing.isLocked !== box.isLocked ? !box.isLocked : box.date.getTime() > existing.date.getTime();
        if (better) {
            // Keep any intel only the other copy had.
            byName.set(key, {
                ...box,
                difficulty: box.difficulty ?? existing.difficulty,
                os: box.os ?? existing.os,
                platform: box.platform ?? existing.platform,
                season: box.season ?? existing.season,
                cves: Array.from(new Set([...box.cves, ...existing.cves])).sort(),
            });
        }
    }

    return Array.from(byName.values()).sort((a, b) => b.date.getTime() - a.date.getTime());
}

export async function getSiteConfig(): Promise<typeof DEFAULT_CONFIG> {
    const setting = await prisma.setting.findUnique({ where: { key: "homepage_config" } });
    if (!setting) return DEFAULT_CONFIG;
    try {
        return { ...DEFAULT_CONFIG, ...JSON.parse(setting.value) };
    } catch {
        return DEFAULT_CONFIG;
    }
}
