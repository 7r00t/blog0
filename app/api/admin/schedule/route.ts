import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// This endpoint can be called by a cron job (e.g., every minute via Vercel Cron or cURL)
// It auto-publishes posts where publishAt <= now and status is still DRAFT
export async function GET() {
    try {
        const now = new Date().toISOString();

        // Find all posts due for publishing
        const duePosts: any[] = await prisma.$queryRawUnsafe(`
            SELECT "id", "title" FROM "Post"
            WHERE "publishAt" IS NOT NULL
              AND "publishAt" <= '${now}'
              AND "status" = 'DRAFT'
        `);

        if (duePosts.length === 0) {
            return NextResponse.json({ published: 0 });
        }

        for (const post of duePosts) {
            await prisma.$executeRaw`
                UPDATE "Post" SET "status" = 'PUBLISHED', "publishAt" = NULL WHERE "id" = ${post.id}
            `;
        }

        return NextResponse.json({
            published: duePosts.length,
            posts: duePosts.map((p) => p.title)
        });

    } catch (e) {
        console.error("[SCHEDULE_ERROR]:", e);
        return NextResponse.json({ error: "Schedule check failed" }, { status: 500 });
    }
}
