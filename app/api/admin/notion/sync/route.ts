import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { syncPostsFromNotion } from "@/lib/notion/sync";
import { logActivity } from "@/lib/logger";

export async function POST(req: Request) {
    const session = await auth();
    if (!session || (session.user as { role?: string }).role !== "ADMIN") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));

    try {
        const summary = await syncPostsFromNotion({
            authorEmail: session.user?.email ?? null,
            force: body?.force === true,
        });

        await logActivity(
            "NOTION_SYNC",
            `Synced from Notion${body?.force ? " (full)" : ""}: ${summary.created} created, ${summary.updated} updated, ${summary.unchanged ?? 0} unchanged, ${summary.errors.length} errors`,
            session.user?.id
        );

        return NextResponse.json({ data: summary });
    } catch (error) {
        console.error("[NOTION_SYNC_ERROR]", error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "Notion sync failed" },
            { status: 500 }
        );
    }
}
