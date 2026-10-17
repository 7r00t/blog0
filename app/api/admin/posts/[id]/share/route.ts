import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";
import { logActivity } from "@/lib/logger";

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session || (session.user as any).role !== "ADMIN") {
        return NextResponse.json({ error: "Unauthorized access" }, { status: 403 });
    }

    try {
        const body = await req.json();
        const { id } = await context.params;
        const expiresInMinutes = parseInt(body.expiresInMinutes || "60", 10);
        const maxViews = body.maxViews ? parseInt(body.maxViews, 10) : null;

        // Generate secure random token
        const shareToken = crypto.randomBytes(32).toString('hex');

        // Calculate expiration
        const expirationDate = new Date();
        expirationDate.setMinutes(expirationDate.getMinutes() + expiresInMinutes);

        // Reset view count and set token via raw SQL
        if (maxViews !== null) {
            await prisma.$executeRaw`
                UPDATE "Post"
                SET "shareToken" = ${shareToken}, 
                    "shareExpiresAt" = ${expirationDate},
                    "shareMaxViews" = ${maxViews},
                    "shareViewCount" = 0
                WHERE "id" = ${id}
            `;
        } else {
            await prisma.$executeRaw`
                UPDATE "Post"
                SET "shareToken" = ${shareToken}, 
                    "shareExpiresAt" = ${expirationDate},
                    "shareMaxViews" = NULL,
                    "shareViewCount" = 0
                WHERE "id" = ${id}
            `;
        }

        // Get post title for logging
        const posts: any[] = await prisma.$queryRaw`SELECT "title" FROM "Post" WHERE "id" = ${id}`;
        const title = posts[0]?.title || "Unknown";

        const durationText = expiresInMinutes >= 60
            ? `${expiresInMinutes / 60} hour(s)`
            : `${expiresInMinutes} minute(s)`;

        const maxViewsText = maxViews ? `, max ${maxViews} views` : "";

        await logActivity(
            "UPDATE_POST",
            `Generated secure draft link for "${title}" (Valid for ${durationText}${maxViewsText})`,
            (session.user as any).id
        );

        return NextResponse.json({
            success: true,
            shareToken,
            shareExpiresAt: expirationDate.toISOString(),
            shareMaxViews: maxViews,
            shareViewCount: 0
        });

    } catch (error) {
        console.error("[SHARE_TOKEN_ERROR]:", error);
        return NextResponse.json({ error: "Failed to generate draft link" }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session || (session.user as any).role !== "ADMIN") {
        return NextResponse.json({ error: "Unauthorized access" }, { status: 403 });
    }

    try {
        const { id } = await context.params;

        // Clear share link logs too
        await prisma.$executeRaw`DELETE FROM "ShareLinkLog" WHERE "postId" = ${id}`;

        await prisma.$executeRaw`
            UPDATE "Post"
            SET "shareToken" = NULL, "shareExpiresAt" = NULL, "shareMaxViews" = NULL, "shareViewCount" = 0
            WHERE "id" = ${id}
        `;

        const posts: any[] = await prisma.$queryRaw`SELECT "title" FROM "Post" WHERE "id" = ${id}`;
        const title = posts[0]?.title || "Unknown";

        await logActivity(
            "UPDATE_POST",
            `Revoked draft link for "${title}"`,
            (session.user as any).id
        );

        return NextResponse.json({ success: true });

    } catch (error) {
        console.error("[REVOKE_TOKEN_ERROR]:", error);
        return NextResponse.json({ error: "Failed to revoke draft link" }, { status: 500 });
    }
}
