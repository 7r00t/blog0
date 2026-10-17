import { prisma } from "@/lib/prisma";
import { isEffectivelyLocked, type PostType } from "@/lib/post-types";

const listSelect = {
    id: true, title: true, slug: true, excerpt: true, content: true, coverImage: true,
    isLocked: true, views: true, readTime: true, createdAt: true, type: true,
    platform: true, machineType: true, htbSeason: true, htbStatus: true,
    category: { select: { name: true } },
    tags: { select: { tag: { select: { id: true, name: true, slug: true } } } },
} as const;

// Older rows store createdAt as TEXT in SQLite, so SQL ordering/filtering on it is
// unreliable — sort in JS (the post list is small).
export async function getPublishedPosts(type?: PostType) {
    const posts = await prisma.post.findMany({
        where: { status: "PUBLISHED", ...(type ? { type } : {}) },
        select: listSelect,
    });
    return posts
        // isLocked here is what the public sees: ACTIVE-machine writeups count as locked.
        .map((p) => ({ ...p, isLocked: isEffectivelyLocked(p), title: p.title.trim(), createdAt: new Date(p.createdAt) }))
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export type ListedPost = Awaited<ReturnType<typeof getPublishedPosts>>[number];
