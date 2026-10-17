import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
    try {
        const session = await auth();
        if (!session || (session.user as any).role !== "ADMIN") {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Fetch all data from all tables
        const [users, settings, posts, categories, tags, postTags, comments] = await Promise.all([
            prisma.user.findMany(),
            prisma.setting.findMany(),
            prisma.post.findMany(),
            prisma.category.findMany(),
            prisma.tag.findMany(),
            prisma.postTag.findMany(),
            prisma.comment.findMany(),
        ]);

        const backupData = {
            version: "1.0",
            timestamp: new Date().toISOString(),
            data: {
                users,
                settings,
                posts,
                categories,
                tags,
                postTags,
                comments,
            },
        };

        const jsonString = JSON.stringify(backupData, null, 2);
        const fileName = `backup_${new Date().toISOString().split('T')[0]}.json`;

        const { logActivity } = await import("@/lib/logger");
        await logActivity("GENERATE_BACKUP", `Generated file: ${fileName}`, session.user?.id);

        return new NextResponse(jsonString, {
            headers: {
                "Content-Type": "application/json",
                "Content-Disposition": `attachment; filename="${fileName}"`,
            },
        });
    } catch (error) {
        console.error("[BACKUP_ERROR]:", error);
        return NextResponse.json({ error: "Failed to generate backup" }, { status: 500 });
    }
}
