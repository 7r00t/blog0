import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session || (session.user as any).role !== "ADMIN") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id } = await context.params;

    try {
        const logs: any[] = await prisma.$queryRawUnsafe(`
            SELECT "id", "ip", "userAgent", "accessedAt"
            FROM "ShareLinkLog"
            WHERE "postId" = '${id}'
            ORDER BY "accessedAt" DESC
            LIMIT 20
        `);

        const viewCount: any[] = await prisma.$queryRaw`
            SELECT "shareViewCount", "shareMaxViews" FROM "Post" WHERE "id" = ${id}
        `;

        return NextResponse.json({
            logs,
            viewCount: viewCount[0]?.shareViewCount || 0,
            maxViews: viewCount[0]?.shareMaxViews || null
        });

    } catch (e) {
        console.error("[ACCESS_LOG_ERROR]:", e);
        return NextResponse.json({ error: "Failed to get access logs" }, { status: 500 });
    }
}
