import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/logger";

/** Publishes drafts whose "publish at" time has passed. */
export async function publishScheduledPosts() {
    // publishAt is stored as TEXT for some rows, so compare in JS rather than SQL.
    const drafts = await prisma.post.findMany({
        where: { status: "DRAFT", publishAt: { not: null } },
        select: { id: true, title: true, slug: true, publishAt: true },
    });
    const now = Date.now();
    const due = drafts.filter((p) => p.publishAt && new Date(p.publishAt).getTime() <= now);

    for (const post of due) {
        await prisma.post.update({
            where: { id: post.id },
            data: { status: "PUBLISHED", pipeline: "PUBLISHED", publishAt: null },
        });
        await logActivity("UPDATE_POST", `Scheduled publish: ${post.slug}`);
    }
    return { published: due.map((p) => p.title.trim()) };
}
