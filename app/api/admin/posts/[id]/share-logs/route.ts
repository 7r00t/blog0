import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session || session.user?.role !== "ADMIN") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id } = await context.params;

    try {
        const [logs, post] = await Promise.all([
            prisma.shareLinkLog.findMany({
                where: { postId: id },
                orderBy: { accessedAt: "desc" },
                take: 20,
                select: { id: true, ip: true, userAgent: true, accessedAt: true },
            }),
            prisma.post.findUnique({ where: { id }, select: { shareViewCount: true, shareMaxViews: true } }),
        ]);

        return NextResponse.json({
            logs,
            viewCount: post?.shareViewCount ?? 0,
            maxViews: post?.shareMaxViews ?? null,
        });
    } catch (e) {
        console.error("[ACCESS_LOG_ERROR]:", e);
        return NextResponse.json({ error: "Failed to get access logs" }, { status: 500 });
    }
}
