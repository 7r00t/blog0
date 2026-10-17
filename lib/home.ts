import { prisma } from "@/lib/prisma";
import { getPublishedPosts, type ListedPost } from "@/lib/posts";
import { getPwnedBoxes, type PwnedBox } from "@/lib/pwned";
import { publicTags } from "@/lib/box-intel";
import type { HackingCard } from "@/lib/currently-hacking";
import { getCurrentlyHackingConfig } from "@/lib/currently-hacking-server";

export const FEATURED_SETTING_KEY = "homepage_featured";

export async function getFeaturedPostId(): Promise<string | null> {
    const setting = await prisma.setting.findUnique({ where: { key: FEATURED_SETTING_KEY } });
    return setting?.value || null;
}

// Tags that describe difficulty/platform/CVE ids rather than a topic.
const NOT_TOPICS = /^(easy|medium|hard|insane|htb|hackthebox|thm|tryhackme|seasonal|season\s?\d+|cve-.*|writeup|ctf)$/i;

export type Topic = { name: string; count: number; href: string };
export type HeatDay = { date: string; count: number };

function topicsFrom(posts: ListedPost[]): Topic[] {
    const byKey = new Map<string, { name: string; count: number; writeups: number }>();
    for (const post of posts) {
        // Locked writeups only contribute non-spoiler tags.
        for (const { tag } of publicTags(post.tags, post.isLocked)) {
            if (NOT_TOPICS.test(tag.name.trim())) continue;
            const key = tag.name.trim().toLowerCase();
            const entry = byKey.get(key) ?? { name: tag.name.trim(), count: 0, writeups: 0 };
            entry.count++;
            if (post.type !== "ARTICLE") entry.writeups++;
            byKey.set(key, entry);
        }
    }
    return Array.from(byKey.values())
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
        .slice(0, 14)
        .map((t) => ({
            name: t.name,
            count: t.count,
            // Send people to whichever section mostly uses the tag.
            href: `${t.writeups * 2 >= t.count ? "/writeups" : "/blog"}?q=${encodeURIComponent(t.name)}`,
        }));
}

function heatmapFrom(posts: ListedPost[], weeks = 26): HeatDay[] {
    const counts = new Map<string, number>();
    for (const p of posts) {
        const key = p.createdAt.toISOString().slice(0, 10);
        counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    // Start on a Monday so columns are whole weeks.
    const start = new Date(today);
    start.setUTCDate(start.getUTCDate() - (weeks * 7 - 1) - ((today.getUTCDay() + 6) % 7));
    const days: HeatDay[] = [];
    for (const d = new Date(start); d <= today; d.setUTCDate(d.getUTCDate() + 1)) {
        const key = d.toISOString().slice(0, 10);
        days.push({ date: key, count: counts.get(key) ?? 0 });
    }
    return days;
}

async function getCurrentlyHacking(posts: ListedPost[], boxes: PwnedBox[]) {
    const config = await getCurrentlyHackingConfig();
    if (!config.enabled) return null;

    let cards: HackingCard[];
    if (config.mode === "manual") {
        const seen = new Set<string>();
        cards = config.entries
            // Older saves may contain the same box twice; show it once.
            .filter((entry) => !seen.has(entry.name.toLowerCase()) && seen.add(entry.name.toLowerCase()))
            .map((entry) => {
                // A linked (published) writeup gives the card its link, lock and avatar.
                const post = entry.postSlug ? posts.find((p) => p.slug === entry.postSlug) : undefined;
                return {
                    name: entry.name,
                    href: post ? `/blog/${post.slug}` : null,
                    locked: post?.isLocked ?? false,
                    image: post?.coverImage ?? null,
                };
            });
    } else {
        cards = boxes
            .filter((b) => b.status === "ACTIVE")
            .slice(0, 4)
            .map((b) => ({
                name: b.name,
                href: `/blog/${b.slug}`,
                locked: b.isLocked,
                image: posts.find((p) => p.slug === b.slug)?.coverImage ?? null,
            }));
    }
    if (cards.length === 0) return null;

    const season = boxes.find((b) => b.status === "ACTIVE" && b.season)?.season;
    return {
        label: config.label || (config.mode === "auto" && season ? `Season ${season}` : ""),
        title: config.title || "Currently Hacking",
        subtitle: config.subtitle,
        cards,
    };
}

export async function getHomeData() {
    const [posts, boxes, featuredId] = await Promise.all([getPublishedPosts(), getPwnedBoxes(), getFeaturedPostId()]);
    const articles = posts.filter((p) => p.type === "ARTICLE");
    const writeups = posts.filter((p) => p.type !== "ARTICLE");

    // Pinned post if set (and still published), otherwise the latest article.
    const featured = posts.find((p) => p.id === featuredId) ?? articles[0] ?? null;

    return {
        featured,
        latestArticles: articles.filter((p) => p.id !== featured?.id).slice(0, 3),
        latestWriteups: writeups.filter((p) => p.id !== featured?.id).slice(0, 3),
        hacking: await getCurrentlyHacking(posts, boxes),
        stats: {
            boxesRooted: boxes.length,
            cves: new Set(boxes.flatMap((b) => b.cves)).size,
            articles: articles.length,
            writeups: writeups.length,
        },
        topics: topicsFrom(posts),
        heatmap: heatmapFrom(posts),
    };
}
