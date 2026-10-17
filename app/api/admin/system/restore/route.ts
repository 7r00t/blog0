import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
    try {
        const session = await auth();
        if (!session || (session.user as any).role !== "ADMIN") {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const { data } = body;

        if (!data) {
            return NextResponse.json({ error: "Invalid backup data" }, { status: 400 });
        }

        // Use a transaction to perform the restore
        await prisma.$transaction(async (tx) => {
            // 1. Wipe existing data in reverse order of dependencies
            await tx.comment.deleteMany();
            await tx.postTag.deleteMany();
            await tx.tag.deleteMany();
            await tx.post.deleteMany();
            await tx.category.deleteMany();
            await tx.setting.deleteMany();
            await tx.user.deleteMany();

            // 2. Repopulate data
            // We use createMany if supported, but for SQLite (default provider here) 
            // it has some limitations. We'll use individual creates or simple loops for safety.

            if (data.users?.length) {
                for (const user of data.users) {
                    await tx.user.create({ data: user });
                }
            }
            if (data.settings?.length) {
                for (const setting of data.settings) {
                    await tx.setting.create({ data: setting });
                }
            }
            if (data.categories?.length) {
                for (const category of data.categories) {
                    await tx.category.create({ data: category });
                }
            }
            if (data.posts?.length) {
                for (const post of data.posts) {
                    await tx.post.create({ data: post });
                }
            }
            if (data.tags?.length) {
                for (const tag of data.tags) {
                    await tx.tag.create({ data: tag });
                }
            }
            if (data.postTags?.length) {
                for (const postTag of data.postTags) {
                    await tx.postTag.create({ data: postTag });
                }
            }
            if (data.comments?.length) {
                for (const comment of data.comments) {
                    await tx.comment.create({ data: comment });
                }
            }
        });

        const { logActivity } = await import("@/lib/logger");
        await logActivity("RESTORE_BACKUP", "System wiped and fully restored from backup payload.", session.user?.id);

        return NextResponse.json({ message: "System restored successfully" });
    } catch (error) {
        console.error("[RESTORE_ERROR]:", error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "Failed to restore system" },
            { status: 500 }
        );
    }
}
