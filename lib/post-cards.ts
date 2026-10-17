import { deriveBoxIntel, postDescription, publicTags } from "@/lib/box-intel";
import type { ListedPost } from "@/lib/posts";

// Serializable card data for client listings — never includes post content,
// so locked writeups can't leak through the RSC payload.
export type CardPost = {
    id: string;
    slug: string;
    title: string;
    name: string;
    summary: string;
    coverImage: string | null;
    isLocked: boolean;
    views: number;
    readTime: number;
    date: string;
    category: string | null;
    tags: string[];
    platform: string | null;
    machineType: string | null;
    difficulty: string | null;
    os: string | null;
    season: number | null;
    status: string | null;
    cveCount: number;
};

export function toCardPost(post: ListedPost): CardPost {
    // Locked posts: no CVEs and no technique tags on public cards.
    const intel = deriveBoxIntel(post, { includeContent: false, hideSensitive: post.isLocked });
    let summary = postDescription(post);
    if (summary.endsWith("writeup by 7r00t.")) {
        // No excerpt or intro to show — say something useful instead of repeating the title.
        summary = post.isLocked
            ? "Locked while the machine is active — target intel is public, the full chain unlocks on retirement."
            : post.type === "ARTICLE" ? "Read the full article." : "Full walkthrough from recon to root.";
    }
    return {
        id: post.id,
        slug: post.slug,
        title: post.title,
        name: intel.name,
        summary,
        coverImage: post.coverImage,
        isLocked: post.isLocked,
        views: post.views,
        readTime: post.readTime,
        date: post.createdAt.toISOString(),
        category: post.category?.name ?? null,
        tags: publicTags(post.tags, post.isLocked).map((t) => t.tag.name),
        platform: intel.platform,
        machineType: post.machineType,
        difficulty: intel.difficulty,
        os: intel.os,
        season: intel.season,
        status: intel.status,
        cveCount: intel.cves.length,
    };
}
